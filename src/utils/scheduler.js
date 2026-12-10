export const DAY_START_MIN = 9 * 60 + 30; // 09:30 -> 570
export const DAY_END_MIN = 21 * 60 + 30; // 21:30 -> 1290
export const MIN_SAME_LOCATION_GAP = 210; // 3.5 hours = 210 minutes
export const PREFERRED_SAME_LOCATION_GAP = 225; // 3h 45m preferred
export const MIN_OPERATOR_GAP = 30; // 30 minutes minimum between same operator's consecutive tasks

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

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Picks a natural randomized minute in [DAY_START_MIN, DAY_END_MIN] that satisfies:
 * - Same location gap >= MIN_SAME_LOCATION_GAP (210 min = 3.5h)
 * - Same operator gap >= MIN_OPERATOR_GAP (30 min)
 */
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

  // Prefer natural non-round minutes (not ending in 0 or 5) first for organic look
  const naturalCandidatesPreferred = [];
  const allCandidatesPreferred = [];
  const naturalCandidatesStrict = [];
  const allCandidatesStrict = [];

  for (let m = DAY_START_MIN; m <= DAY_END_MIN; m++) {
    const isNatural = m % 5 !== 0;

    if (checkGap(m, PREFERRED_SAME_LOCATION_GAP)) {
      allCandidatesPreferred.push(m);
      if (isNatural) naturalCandidatesPreferred.push(m);
    } else if (checkGap(m, MIN_SAME_LOCATION_GAP)) {
      allCandidatesStrict.push(m);
      if (isNatural) naturalCandidatesStrict.push(m);
    }
  }

  let pool =
    naturalCandidatesPreferred.length > 0
      ? naturalCandidatesPreferred
      : allCandidatesPreferred.length > 0
        ? allCandidatesPreferred
        : naturalCandidatesStrict.length > 0
          ? naturalCandidatesStrict
          : allCandidatesStrict;

  if (pool.length === 0) return null;

  // If this is the first task for a location, prefer morning/early afternoon (09:30 - 15:30)
  // so a second task later in the day easily fits with 3.5-4h+ separation.
  if (isFirstForLocation) {
    const earlyPool = pool.filter((m) => m <= 15 * 60 + 30);
    if (earlyPool.length > 0 && Math.random() < 0.75) {
      pool = earlyPool;
    }
  }

  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Generates a daily schedule for `targetDate` while strictly enforcing all 4 rules:
 * 1. Device-Location limit: max 1 task per (deviceId, locationId) across all completed history + today.
 * 2. Location daily limit: max 2 tasks per locationId on targetDate.
 * 3. Account daily limit: max 1 task per accountId on targetDate.
 * 4. Timing: 09:30 - 21:30, >= 3.5h between 2 tasks on same location, >= 30m between same operator's tasks, random minutes.
 */
export function generateDailyPlan(data, targetDate = getTodayDateString()) {
  const operators = data.operators || [];
  const devices = data.devices || [];
  const accounts = data.accounts || [];
  const locations = data.locations || [];
  const existingTasks = data.tasks || [];

  const operatorMap = new Map(operators.map((o) => [o.id, o]));

  // Preserve tasks from other dates AND already completed tasks on targetDate
  const otherDaysTasks = existingTasks.filter((t) => t.date !== targetDate);
  const todayDoneTasks = existingTasks.filter(
    (t) => t.date === targetDate && t.status === 'done'
  );

  // Rule 1: Forbidden (deviceId, locationId) pairs from all completed tasks ever + today's done tasks
  const usedDeviceLocation = new Set();
  for (const t of existingTasks) {
    if (t.status === 'done' || (t.date === targetDate && t.status === 'done')) {
      usedDeviceLocation.add(`${t.deviceId}::${t.locationId}`);
    }
  }

  // Rule 2: Location usage today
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

  // Rule 3: Accounts already used today
  const usedAccountsToday = new Set(todayDoneTasks.map((t) => t.accountId));
  const availableAccounts = shuffle(
    accounts.filter((a) => !usedAccountsToday.has(a.id))
  );

  // Rule 4: Operator times today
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

  // Track device task count today for fair distribution
  const deviceCountToday = new Map();
  for (const d of devices) {
    deviceCountToday.set(d.id, 0);
  }
  for (const t of todayDoneTasks) {
    deviceCountToday.set(t.deviceId, (deviceCountToday.get(t.deviceId) || 0) + 1);
  }

  const generatedTasks = [];

  for (const account of availableAccounts) {
    // Build all candidate (location, device) pairs satisfying Rule 1 & Rule 2
    const candidates = [];

    for (const loc of locations) {
      const locTimes = locationTimesToday.get(loc.id) || [];
      if (locTimes.length >= 2) continue; // Rule 2

      for (const dev of devices) {
        if (!operatorMap.has(dev.operatorId)) continue;
        if (usedDeviceLocation.has(`${dev.id}::${loc.id}`)) continue; // Rule 1

        candidates.push({
          loc,
          dev,
          locCount: locTimes.length,
          opCount: (operatorTimesToday.get(dev.operatorId) || []).length,
          devCount: deviceCountToday.get(dev.id) || 0,
          rand: Math.random(),
        });
      }
    }

    if (candidates.length === 0) break;

    // Sort candidates:
    // 1) Locations with 0 tasks today before 1 task today
    // 2) Operator with fewer tasks today (balance Emirhan & Sezer)
    // 3) Device with fewer tasks today
    // 4) Random tie-breaker
    candidates.sort((a, b) => {
      if (a.locCount !== b.locCount) return a.locCount - b.locCount;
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
        accountId: account.id,
        accountEmail: account.email,
        locationId: cand.loc.id,
        locationName: cand.loc.name,
        status: 'pending',
        completedAt: null,
      };

      generatedTasks.push(task);
      usedDeviceLocation.add(`${cand.dev.id}::${cand.loc.id}`);
      locTimes.push(pickedMinute);
      opTimes.push(pickedMinute);
      usedAccountsToday.add(account.id);
      deviceCountToday.set(cand.dev.id, (deviceCountToday.get(cand.dev.id) || 0) + 1);
      placed = true;
      break;
    }

    if (!placed) {
      // No valid time slot remains for any candidate pair
      break;
    }
  }

  const todayAllTasks = [...todayDoneTasks, ...generatedTasks].sort(
    (a, b) => (a.minutes ?? parseTimeToMinutes(a.time)) - (b.minutes ?? parseTimeToMinutes(b.time))
  );

  const allTasks = [...otherDaysTasks, ...todayAllTasks];

  return {
    generatedCount: generatedTasks.length,
    preservedDoneCount: todayDoneTasks.length,
    todayTasks: todayAllTasks,
    allTasks,
  };
}

/**
 * Validates that a schedule strictly obeys all 4 business rules.
 * Returns { valid: boolean, violations: string[] }.
 */
export function validateSchedule(allTasks, targetDate) {
  const violations = [];
  const todayTasks = allTasks.filter((t) => t.date === targetDate);
  const pastDonePairs = new Set();

  for (const t of allTasks) {
    if (t.date !== targetDate && t.status === 'done') {
      pastDonePairs.add(`${t.deviceId}::${t.locationId}`);
    }
  }

  // Rule 1: Device-Location uniqueness (against past done AND within today)
  const todayPairs = new Set();
  for (const t of todayTasks) {
    const key = `${t.deviceId}::${t.locationId}`;
    if (pastDonePairs.has(key)) {
      violations.push(`Kural 1 ihlali (geçmişle çakışma): ${t.deviceName} -> ${t.locationName}`);
    }
    if (todayPairs.has(key)) {
      violations.push(`Kural 1 ihlali (aynı gün tekrar): ${t.deviceName} -> ${t.locationName}`);
    }
    todayPairs.add(key);
  }

  // Rule 2: Location daily limit <= 2 & Rule 4 same-location gap >= 210m
  const byLocation = new Map();
  for (const t of todayTasks) {
    if (!byLocation.has(t.locationId)) byLocation.set(t.locationId, []);
    byLocation.get(t.locationId).push(t);
  }
  for (const [locId, list] of byLocation.entries()) {
    if (list.length > 2) {
      violations.push(`Kural 2 ihlali: Lokasyon ${locId} için ${list.length} görev var.`);
    }
    if (list.length === 2) {
      const m0 = list[0].minutes ?? parseTimeToMinutes(list[0].time);
      const m1 = list[1].minutes ?? parseTimeToMinutes(list[1].time);
      if (Math.abs(m1 - m0) < MIN_SAME_LOCATION_GAP) {
        violations.push(
          `Kural 4 ihlali (lokasyon aralığı < 210dk): ${list[0].locationName} (${list[0].time} & ${list[1].time})`
        );
      }
    }
  }

  // Rule 3: Account daily limit <= 1
  const seenAccounts = new Set();
  for (const t of todayTasks) {
    if (seenAccounts.has(t.accountId)) {
      violations.push(`Kural 3 ihlali: Hesap ${t.accountEmail} günde birden fazla kez atanmış.`);
    }
    seenAccounts.add(t.accountId);
  }

  // Rule 4: Time bounds & Operator consecutive gap >= 30m
  const byOperator = new Map();
  for (const t of todayTasks) {
    const m = t.minutes ?? parseTimeToMinutes(t.time);
    if (m < DAY_START_MIN || m > DAY_END_MIN) {
      violations.push(`Kural 4 ihlali (saat dışı): ${t.time}`);
    }
    if (!byOperator.has(t.operatorId)) byOperator.set(t.operatorId, []);
    byOperator.get(t.operatorId).push(m);
  }
  for (const [opId, mins] of byOperator.entries()) {
    mins.sort((a, b) => a - b);
    for (let i = 1; i < mins.length; i++) {
      if (mins[i] - mins[i - 1] < MIN_OPERATOR_GAP) {
        violations.push(
          `Kural 4 ihlali (operatör aralığı < 30dk): ${opId} (${formatMinutes(mins[i - 1])} & ${formatMinutes(mins[i])})`
        );
      }
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}
