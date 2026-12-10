export const DAY_START_MIN = 9 * 60 + 30; // 09:30 -> 570
export const DAY_END_MIN = 21 * 60 + 30; // 21:30 -> 1290
export const MIN_SAME_LOCATION_GAP = 210; // 3.5 hours = 210 minutes
export const PREFERRED_SAME_LOCATION_GAP = 225; // 3h 45m preferred
export const MIN_OPERATOR_GAP = 30; // 30 minutes minimum between same operator's tasks
export const PHOTO_INTERVAL = 4; // Her 4 yorumdan 1'i fotoğraflı

export function formatMinutes(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function parseTimeToMinutes(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') return DAY_START_MIN;
  const [h, m] = timeStr.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return DAY_START_MIN;
  return h * 60 + m;
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function pickValidMinute(locationTimes, operatorTimes, isFirstForLocation) {
  const checkGap = (candidate, locGap) => {
    for (const lt of locationTimes) {
      if (Math.abs(candidate - lt) < locGap) return false;
    }
    for (const ot of operatorTimes) {
      if (Math.abs(candidate - ot) < MIN_OPERATOR_GAP) return false;
    }
    return true;
  };

  const naturalPreferred = [];
  const allPreferred = [];
  const naturalStrict = [];
  const allStrict = [];

  for (let m = DAY_START_MIN; m <= DAY_END_MIN; m++) {
    const isNatural = m % 5 !== 0;

    if (checkGap(m, PREFERRED_SAME_LOCATION_GAP)) {
      allPreferred.push(m);
      if (isNatural) naturalPreferred.push(m);
    } else if (checkGap(m, MIN_SAME_LOCATION_GAP)) {
      allStrict.push(m);
      if (isNatural) naturalStrict.push(m);
    }
  }

  let pool =
    naturalPreferred.length > 0
      ? naturalPreferred
      : allPreferred.length > 0
        ? allPreferred
        : naturalStrict.length > 0
          ? naturalStrict
          : allStrict;

  if (pool.length === 0) return null;

  if (isFirstForLocation) {
    const earlyPool = pool.filter((m) => m <= 15 * 60 + 15);
    if (earlyPool.length > 0 && Math.random() < 0.75) {
      pool = earlyPool;
    }
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Computes for each location how many non-photo completed tasks have occurred
 * since the last photo review, and assigns `requiresPhoto: true` to newly generated
 * pending tasks so that at least 1 in every 4 reviews per location has a photo.
 */
function applyPhotoCadence(otherDaysTasks, todayDoneTasks, generatedTasks) {
  const generatedIds = new Set(generatedTasks.map((t) => t.id));
  const combined = [...otherDaysTasks, ...todayDoneTasks, ...generatedTasks];

  const byLocation = new Map();
  for (const t of combined) {
    if (!byLocation.has(t.locationId)) byLocation.set(t.locationId, []);
    byLocation.get(t.locationId).push(t);
  }

  for (const list of byLocation.values()) {
    list.sort((a, b) => {
      const d = (a.date || '').localeCompare(b.date || '');
      if (d !== 0) return d;
      return (a.minutes ?? parseTimeToMinutes(a.time)) - (b.minutes ?? parseTimeToMinutes(b.time));
    });

    let sinceLastPhoto = 0;
    for (const t of list) {
      // Skip non-done tasks from other days
      if (!generatedIds.has(t.id) && t.status !== 'done') continue;

      if (generatedIds.has(t.id)) {
        if (sinceLastPhoto >= PHOTO_INTERVAL - 1) {
          t.requiresPhoto = true;
          sinceLastPhoto = 0;
        } else {
          t.requiresPhoto = false;
          sinceLastPhoto += 1;
        }
      } else if (t.requiresPhoto) {
        sinceLastPhoto = 0;
      } else {
        sinceLastPhoto += 1;
      }
    }
  }
}

/**
 * Generates a daily schedule for `targetDate` enforcing:
 * 1. Account -> Device -> Operator strict ownership (each email belongs to its assigned phone).
 * 2. Account-Location ALL-TIME max 1 (never reuse an email on a location it already reviewed).
 * 3. Device-Location DAILY max 1 (preferred); ONLY falls back to same device on same location
 *    if no other device has an eligible unused email for that location (still >= 3.5h apart).
 * 4. Location DAILY max 2.
 * 5. Account DAILY max 1.
 * 6. Timing: 09:30 - 21:30 random natural minutes; >= 3.5h gap on same location; >= 30m gap per operator.
 * 7. Photo cadence: 1 in every 4 reviews per location marked `requiresPhoto: true`.
 */
export function generateDailyPlan(data, targetDate = getTodayDateString()) {
  const operators = data.operators || [];
  const devices = data.devices || [];
  const accounts = data.accounts || [];
  const locations = data.locations || [];
  const existingTasks = data.tasks || [];

  const operatorMap = new Map(operators.map((o) => [o.id, o]));
  const deviceMap = new Map(devices.map((d) => [d.id, d]));

  const otherDaysTasks = existingTasks.filter((t) => t.date !== targetDate);
  const todayDoneTasks = existingTasks.filter(
    (t) => t.date === targetDate && t.status === 'done'
  );

  // Rule 1: Account-Location ALL-TIME uniqueness (check both accountId & normalized email)
  const usedAccountIdOnLocation = new Set();
  const usedEmailOnLocation = new Set();
  for (const t of existingTasks) {
    if (t.status === 'done') {
      usedAccountIdOnLocation.add(`${t.accountId}::${t.locationId}`);
      usedEmailOnLocation.add(`${normalizeEmail(t.accountEmail)}::${t.locationId}`);
    }
  }

  // Rule 2: Device-Location DAILY usage
  const deviceLocationCountToday = new Map();
  for (const t of todayDoneTasks) {
    const key = `${t.deviceId}::${t.locationId}`;
    deviceLocationCountToday.set(key, (deviceLocationCountToday.get(key) || 0) + 1);
  }

  // Rule 3: Location DAILY usage & times
  const locationTimesToday = new Map();
  for (const loc of locations) {
    locationTimesToday.set(loc.id, []);
  }
  for (const t of todayDoneTasks) {
    const mins = typeof t.minutes === 'number' ? t.minutes : parseTimeToMinutes(t.time);
    if (!locationTimesToday.has(t.locationId)) {
      locationTimesToday.set(t.locationId, []);
    }
    locationTimesToday.get(t.locationId).push(mins);
  }

  // Rule 4: Account DAILY usage
  const usedAccountsToday = new Set(todayDoneTasks.map((t) => t.accountId));
  const usedEmailsToday = new Set(todayDoneTasks.map((t) => normalizeEmail(t.accountEmail)));

  // Rule 5: Operator DAILY times
  const operatorTimesToday = new Map();
  for (const op of operators) {
    operatorTimesToday.set(op.id, []);
  }
  for (const t of todayDoneTasks) {
    const mins = typeof t.minutes === 'number' ? t.minutes : parseTimeToMinutes(t.time);
    if (!operatorTimesToday.has(t.operatorId)) {
      operatorTimesToday.set(t.operatorId, []);
    }
    operatorTimesToday.get(t.operatorId).push(mins);
  }

  // Track device total tasks today for even spread
  const deviceTotalToday = new Map();
  for (const d of devices) {
    deviceTotalToday.set(d.id, 0);
  }
  for (const t of todayDoneTasks) {
    deviceTotalToday.set(t.deviceId, (deviceTotalToday.get(t.deviceId) || 0) + 1);
  }

  // Eligible accounts = accounts bound to a valid device & operator
  const validAccounts = accounts.filter((acc) => {
    const dev = deviceMap.get(acc.deviceId);
    return dev && operatorMap.has(dev.operatorId);
  });

  const generatedTasks = [];
  const maxPossibleSlots = locations.length * 2;

  for (let step = 0; step < maxPossibleSlots; step++) {
    const candidates = [];

    for (const loc of locations) {
      const locTimes = locationTimesToday.get(loc.id) || [];
      if (locTimes.length >= 2) continue; // Rule 3: max 2 per location per day

      for (const acc of validAccounts) {
        const emailNorm = normalizeEmail(acc.email);
        if (usedAccountsToday.has(acc.id) || usedEmailsToday.has(emailNorm)) continue; // Rule 4
        if (
          usedAccountIdOnLocation.has(`${acc.id}::${loc.id}`) ||
          usedEmailOnLocation.has(`${emailNorm}::${loc.id}`)
        ) {
          continue; // Rule 1: email never repeats on same location
        }

        const dev = deviceMap.get(acc.deviceId);
        const sameDevLocCount = deviceLocationCountToday.get(`${dev.id}::${loc.id}`) || 0;

        candidates.push({
          loc,
          acc,
          dev,
          locCount: locTimes.length,
          isSameDeviceFallback: sameDevLocCount > 0 ? 1 : 0,
          opCount: (operatorTimesToday.get(dev.operatorId) || []).length,
          devCount: deviceTotalToday.get(dev.id) || 0,
          rand: Math.random(),
        });
      }
    }

    if (candidates.length === 0) break;

    // Priority order:
    // 1) Locations with 0 tasks today before 1 task today (cover all locations first)
    // 2) Different phone on same location before same-phone fallback (strictly prefer distinct devices!)
    // 3) Operator with fewer tasks today (fair Sezer / Emirhan split)
    // 4) Device with fewer tasks today (spread across phones)
    // 5) Random tie-breaker
    candidates.sort((a, b) => {
      if (a.locCount !== b.locCount) return a.locCount - b.locCount;
      if (a.isSameDeviceFallback !== b.isSameDeviceFallback) {
        return a.isSameDeviceFallback - b.isSameDeviceFallback;
      }
      if (a.opCount !== b.opCount) return a.opCount - b.opCount;
      if (a.devCount !== b.devCount) return a.devCount - b.devCount;
      return a.rand - b.rand;
    });

    let placed = false;
    for (const cand of candidates) {
      const locTimes = locationTimesToday.get(cand.loc.id) || [];
      const opTimes = operatorTimesToday.get(cand.dev.operatorId) || [];

      const pickedMinute = pickValidMinute(locTimes, opTimes, locTimes.length === 0);
      if (pickedMinute === null) continue;

      const op = operatorMap.get(cand.dev.operatorId);
      const task = {
        id: generateId('task'),
        date: targetDate,
        time: formatMinutes(pickedMinute),
        minutes: pickedMinute,
        operatorId: op.id,
        operatorName: op.name,
        deviceId: cand.dev.id,
        deviceName: cand.dev.name,
        accountId: cand.acc.id,
        accountEmail: cand.acc.email,
        locationId: cand.loc.id,
        locationName: cand.loc.name,
        status: 'pending',
        requiresPhoto: false,
        sameDeviceFallback: cand.isSameDeviceFallback === 1,
        completedAt: null,
      };

      generatedTasks.push(task);

      const emailNorm = normalizeEmail(cand.acc.email);
      usedAccountIdOnLocation.add(`${cand.acc.id}::${cand.loc.id}`);
      usedEmailOnLocation.add(`${emailNorm}::${cand.loc.id}`);
      usedAccountsToday.add(cand.acc.id);
      usedEmailsToday.add(emailNorm);

      const devLocKey = `${cand.dev.id}::${cand.loc.id}`;
      deviceLocationCountToday.set(
        devLocKey,
        (deviceLocationCountToday.get(devLocKey) || 0) + 1
      );

      locTimes.push(pickedMinute);
      opTimes.push(pickedMinute);
      deviceTotalToday.set(cand.dev.id, (deviceTotalToday.get(cand.dev.id) || 0) + 1);
      placed = true;
      break;
    }

    if (!placed) break;
  }

  // Apply 1-in-4 photo cadence chronologically across all locations
  applyPhotoCadence(otherDaysTasks, todayDoneTasks, generatedTasks);

  const todayAllTasks = [...todayDoneTasks, ...generatedTasks].sort(
    (a, b) => (a.minutes ?? parseTimeToMinutes(a.time)) - (b.minutes ?? parseTimeToMinutes(b.time))
  );

  const allTasks = [...otherDaysTasks, ...todayAllTasks];

  return {
    generatedCount: generatedTasks.length,
    preservedDoneCount: todayDoneTasks.length,
    photoCount: generatedTasks.filter((t) => t.requiresPhoto).length,
    todayTasks: todayAllTasks,
    allTasks,
  };
}

/**
 * Validates that a schedule strictly obeys all rules.
 */
export function validateSchedule(allTasks, targetDate, data = null) {
  const violations = [];
  const todayTasks = allTasks.filter((t) => t.date === targetDate);

  // Account -> Device ownership check if data provided
  if (data) {
    const accMap = new Map((data.accounts || []).map((a) => [a.id, a]));
    const devMap = new Map((data.devices || []).map((d) => [d.id, d]));
    for (const t of todayTasks) {
      const acc = accMap.get(t.accountId);
      if (acc && acc.deviceId !== t.deviceId) {
        violations.push(`Cihaz eşleşme ihlali: ${t.accountEmail} yanlış telefona atanmış.`);
      }
      const dev = devMap.get(t.deviceId);
      if (dev && dev.operatorId !== t.operatorId) {
        violations.push(`Operatör eşleşme ihlali: ${t.deviceName} yanlış operatöre atanmış.`);
      }
    }
  }

  // Rule 1: Account-Location ALL-TIME uniqueness
  const pastDoneEmailsOnLoc = new Set();
  for (const t of allTasks) {
    if (t.date !== targetDate && t.status === 'done') {
      pastDoneEmailsOnLoc.add(`${normalizeEmail(t.accountEmail)}::${t.locationId}`);
    }
  }
  const todayEmailLoc = new Set();
  for (const t of todayTasks) {
    const key = `${normalizeEmail(t.accountEmail)}::${t.locationId}`;
    if (pastDoneEmailsOnLoc.has(key)) {
      violations.push(`Kural 1 ihlali (geçmişte yapılmış mail): ${t.accountEmail} -> ${t.locationName}`);
    }
    if (todayEmailLoc.has(key)) {
      violations.push(`Kural 1 ihlali (aynı gün mail-lokasyon): ${t.accountEmail} -> ${t.locationName}`);
    }
    todayEmailLoc.add(key);
  }

  // Rule 3 & 5: Location daily limit <= 2 & same-location gap >= 210m
  const byLocation = new Map();
  for (const t of todayTasks) {
    if (!byLocation.has(t.locationId)) byLocation.set(t.locationId, []);
    byLocation.get(t.locationId).push(t);
  }
  for (const [locId, list] of byLocation.entries()) {
    if (list.length > 2) {
      violations.push(`Kural 3 ihlali: ${locId} için günde ${list.length} görev var.`);
    }
    if (list.length === 2) {
      const m0 = list[0].minutes ?? parseTimeToMinutes(list[0].time);
      const m1 = list[1].minutes ?? parseTimeToMinutes(list[1].time);
      if (Math.abs(m1 - m0) < MIN_SAME_LOCATION_GAP) {
        violations.push(
          `Kural 5 ihlali (lokasyon aralığı < 210dk): ${list[0].locationName} (${list[0].time} & ${list[1].time})`
        );
      }
    }
  }

  // Rule 4: Account daily limit <= 1
  const seenAccounts = new Set();
  for (const t of todayTasks) {
    const key = normalizeEmail(t.accountEmail);
    if (seenAccounts.has(key)) {
      violations.push(`Kural 4 ihlali: ${t.accountEmail} günde birden fazla atanmış.`);
    }
    seenAccounts.add(key);
  }

  // Rule 5: Time bounds & Operator consecutive gap >= 30m
  const byOperator = new Map();
  for (const t of todayTasks) {
    const m = t.minutes ?? parseTimeToMinutes(t.time);
    if (m < DAY_START_MIN || m > DAY_END_MIN) {
      violations.push(`Kural 5 ihlali (saat dışı): ${t.time}`);
    }
    if (!byOperator.has(t.operatorId)) byOperator.set(t.operatorId, []);
    byOperator.get(t.operatorId).push(m);
  }
  for (const [opId, mins] of byOperator.entries()) {
    mins.sort((a, b) => a - b);
    for (let i = 1; i < mins.length; i++) {
      if (mins[i] - mins[i - 1] < MIN_OPERATOR_GAP) {
        violations.push(
          `Kural 5 ihlali (operatör aralığı < 30dk): ${opId} (${formatMinutes(mins[i - 1])} & ${formatMinutes(mins[i])})`
        );
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}
