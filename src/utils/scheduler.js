export const DAY_START_MIN = 9 * 60 + 30; // 09:30 -> 570
export const MORNING_END_MIN = 14 * 60 + 30; // 14:30 -> 870
export const EVENING_START_MIN = 15 * 60 + 30; // 15:30 -> 930
export const DAY_END_MIN = 20 * 60 + 30; // 20:30 -> 1230 (en geç 20:30)
export const MIN_SAME_LOCATION_GAP = 210; // 3.5 saat = 210 dakika
export const PREFERRED_SAME_LOCATION_GAP = 240; // 4 saat tercih
export const MIN_OPERATOR_GAP = 30; // Aynı operatör ardışık görev aralığı >= 30 dk
export const PHOTO_INTERVAL = 4; // Her 4 yorumdan 1'i fotoğraflı
export const DAY_CUTOFF_HOUR = 4; // Gün gece 04:00'te değişir (00:00'da değil)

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

/**
 * Operational day calculation:
 * Day resets at 04:00 AM instead of 00:00.
 * Between 00:00 and 03:59, still counts as the previous calendar day.
 */
export function getTodayDateString(referenceDate = new Date()) {
  const d = new Date(referenceDate);
  if (d.getHours() < DAY_CUTOFF_HOUR) {
    d.setDate(d.getDate() - 1);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Prevents generating a plan for a future operational day before 04:00 AM.
 * Between 00:00 and 03:59, the new calendar day is still locked until 04:00.
 */
export function canGeneratePlanForDate(targetDate, referenceDate = new Date()) {
  const operationalToday = getTodayDateString(referenceDate);
  if (targetDate > operationalToday) {
    const d = new Date(referenceDate);
    const calToday = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (targetDate === calToday && d.getHours() < DAY_CUTOFF_HOUR) {
      return {
        allowed: false,
        shortLabel: '04:00 Sonrası Açılır',
        reason: 'Yeni günün planı gece 04:00 sonrası oluşturulabilir.',
      };
    }
    return {
      allowed: false,
      shortLabel: '04:00 Sonrası Açılır',
      reason: 'Sonraki günün planı günü gelince (gece 04:00 sonrası) oluşturulabilir.',
    };
  }
  return { allowed: true };
}

function generateId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

/**
 * Checks if an account is explicitly excluded from reviewing a specific location.
 */
function isAccountExcludedFromLocation(acc, locationId, locationName = '') {
  if (!acc) return false;
  if (Array.isArray(acc.excludedLocationIds) && acc.excludedLocationIds.includes(locationId)) {
    return true;
  }
  const email = normalizeEmail(acc.email);
  const locName = String(locationName || '').toLowerCase();
  if (
    (email === 'gebzecekicitr@gmail.com' || email === 'gebzecekicitr@gmaiil.com') &&
    (locationId === 'loc-gebze' || locName.includes('gebze faruk abi'))
  ) {
    return true;
  }
  return false;
}

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks a randomized natural minute within a preferred window ('morning' | 'evening' | 'any'),
 * strictly within [09:30, 20:30], respecting:
 * - Same location gap >= 210 min (preferred >= 240 min)
 * - Same operator gap >= 30 min
 */
function pickValidMinute(locationTimes, operatorTimes, windowMode = 'any') {
  const checkGap = (candidate, locGap) => {
    for (const lt of locationTimes) {
      if (Math.abs(candidate - lt) < locGap) return false;
    }
    for (const ot of operatorTimes) {
      if (Math.abs(candidate - ot) < MIN_OPERATOR_GAP) return false;
    }
    return true;
  };

  const rangeFor = (mode) => {
    if (mode === 'morning') return [DAY_START_MIN, MORNING_END_MIN];
    if (mode === 'evening') return [EVENING_START_MIN, DAY_END_MIN];
    return [DAY_START_MIN, DAY_END_MIN];
  };

  const searchRange = (minM, maxM, locGap) => {
    const natural = [];
    const all = [];
    for (let m = minM; m <= maxM; m++) {
      if (!checkGap(m, locGap)) continue;
      all.push(m);
      if (m % 5 !== 0) natural.push(m);
    }
    const pool = natural.length > 0 ? natural : all;
    if (pool.length === 0) return null;
    return pool[Math.floor(Math.random() * pool.length)];
  };

  const [wStart, wEnd] = rangeFor(windowMode);

  // 1) Try preferred window with 4h gap
  let picked = searchRange(wStart, wEnd, PREFERRED_SAME_LOCATION_GAP);
  if (picked !== null) return picked;

  // 2) Try preferred window with 3.5h gap
  picked = searchRange(wStart, wEnd, MIN_SAME_LOCATION_GAP);
  if (picked !== null) return picked;

  // 3) Fallback to full day [09:30, 20:30] with 4h then 3.5h gap
  picked = searchRange(DAY_START_MIN, DAY_END_MIN, PREFERRED_SAME_LOCATION_GAP);
  if (picked !== null) return picked;

  return searchRange(DAY_START_MIN, DAY_END_MIN, MIN_SAME_LOCATION_GAP);
}

/**
 * Applies 1-in-4 photo cadence per location chronologically across completed history + today's tasks.
 */
function applyPhotoCadence(otherDaysTasks, todayExistingTasks, generatedTasks) {
  const generatedIds = new Set(generatedTasks.map((t) => t.id));
  const combined = [...otherDaysTasks, ...todayExistingTasks, ...generatedTasks];

  const byLocation = new Map();
  for (const t of combined) {
    if (!byLocation.has(t.locationId)) byLocation.set(t.locationId, []);
    byLocation.get(t.locationId).push(t);
  }

  for (const list of byLocation.values()) {
    list.sort((a, b) => {
      const d = (a.date || '').localeCompare(b.date || '');
      if (d !== 0) return d;
      return (
        (a.minutes ?? parseTimeToMinutes(a.time)) -
        (b.minutes ?? parseTimeToMinutes(b.time))
      );
    });

    let sinceLastPhoto = 0;
    for (const t of list) {
      const isNew = generatedIds.has(t.id);
      const isTodayExisting = !isNew && todayExistingTasks.includes(t);
      // Only count completed historical tasks, existing tasks on targetDate, and newly generated tasks
      if (!isNew && !isTodayExisting && t.status !== 'done') continue;

      if (isNew) {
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
 * Generates daily tasks for `targetDate`.
 * IMPORTANT: Existing tasks on `targetDate` (both done AND pending) are LOCKED and preserved.
 * Clicking "Planı Oluştur" again on the same day NEVER reshuffles existing tasks;
 * it only fills missing slots (e.g. if the day has no plan yet, or a new location was added).
 *
 * Rules:
 * - Each location gets 2 tasks per day: 1 Morning/Day (09:30–14:30) and 1 Afternoon/Evening (15:30–20:30).
 * - Whenever possible, the 2 tasks on a location are split between the 2 operators (1 Sezer + 1 Emirhan),
 *   so N locations -> N tasks for Sezer and N tasks for Emirhan.
 * - Each email can review a given location AT MOST ONCE EVER (only `status === 'done'` consumes it permanently;
 *   uncompleted / skipped tasks from past days release their email back to the pool!).
 * - Same phone on same location daily max 1 (fallback allowed only if no other phone has an unused email,
 *   still strictly separated by >= 3.5h morning vs evening).
 * - Same email daily max 1.
 * - Times strictly 09:30 - 20:30, >= 3.5h between same location's 2 tasks, >= 30m between same operator's tasks.
 * - 1 in 4 reviews per location marked `requiresPhoto: true`.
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
  // LOCK all existing tasks for targetDate (both done and pending)
  const todayExistingTasks = existingTasks.filter((t) => t.date === targetDate);

  // Rule 1: Permanent Email-Location consumption = ONLY `status === 'done'` across all days,
  // PLUS any already-scheduled task on `targetDate` (so we don't duplicate on the same day).
  const blockedAccountOnLoc = new Set();
  const blockedEmailOnLoc = new Set();
  for (const t of existingTasks) {
    if (t.status === 'done' || t.date === targetDate) {
      blockedAccountOnLoc.add(`${t.accountId}::${t.locationId}`);
      blockedEmailOnLoc.add(`${normalizeEmail(t.accountEmail)}::${t.locationId}`);
    }
  }

  // Track emails that were previously scheduled as pending (not done) on a location so they get prioritized next time
  const previouslyPendingEmailOnLoc = new Set();
  for (const t of otherDaysTasks) {
    if (t.status !== 'done') {
      previouslyPendingEmailOnLoc.add(`${normalizeEmail(t.accountEmail)}::${t.locationId}`);
    }
  }

  // Track today's existing usage
  const locationTasksToday = new Map();
  for (const loc of locations) {
    locationTasksToday.set(loc.id, []);
  }
  const deviceLocationCountToday = new Map();
  const usedAccountsToday = new Set();
  const usedEmailsToday = new Set();
  const operatorTimesToday = new Map(operators.map((o) => [o.id, []]));
  const deviceTotalToday = new Map(devices.map((d) => [d.id, 0]));

  for (const t of todayExistingTasks) {
    const mins = typeof t.minutes === 'number' ? t.minutes : parseTimeToMinutes(t.time);
    if (!locationTasksToday.has(t.locationId)) {
      locationTasksToday.set(t.locationId, []);
    }
    locationTasksToday.get(t.locationId).push(t);

    const dlKey = `${t.deviceId}::${t.locationId}`;
    deviceLocationCountToday.set(dlKey, (deviceLocationCountToday.get(dlKey) || 0) + 1);

    usedAccountsToday.add(t.accountId);
    usedEmailsToday.add(normalizeEmail(t.accountEmail));

    if (!operatorTimesToday.has(t.operatorId)) {
      operatorTimesToday.set(t.operatorId, []);
    }
    operatorTimesToday.get(t.operatorId).push(mins);
    deviceTotalToday.set(t.deviceId, (deviceTotalToday.get(t.deviceId) || 0) + 1);
  }

  const validAccounts = accounts.filter((acc) => {
    const dev = deviceMap.get(acc.deviceId);
    return dev && operatorMap.has(dev.operatorId);
  });

  const generatedTasks = [];

  const tryPlaceForLocation = (loc, preferredOperatorIds, windowMode) => {
    const locList = locationTasksToday.get(loc.id) || [];
    if (locList.length >= 2) return false;
    const locTimes = locList.map((t) =>
      typeof t.minutes === 'number' ? t.minutes : parseTimeToMinutes(t.time)
    );

    const candidates = [];
    for (const acc of validAccounts) {
      const emailNorm = normalizeEmail(acc.email);
      if (usedAccountsToday.has(acc.id) || usedEmailsToday.has(emailNorm)) continue;
      if (isAccountExcludedFromLocation(acc, loc.id, loc.name)) continue;
      if (
        blockedAccountOnLoc.has(`${acc.id}::${loc.id}`) ||
        blockedEmailOnLoc.has(`${emailNorm}::${loc.id}`)
      ) {
        continue;
      }

      const dev = deviceMap.get(acc.deviceId);
      const opPriority = preferredOperatorIds.indexOf(dev.operatorId);
      const sameDevFallback =
        (deviceLocationCountToday.get(`${dev.id}::${loc.id}`) || 0) > 0 ? 1 : 0;
      const retryPriority = previouslyPendingEmailOnLoc.has(`${emailNorm}::${loc.id}`)
        ? 0
        : 1;

      candidates.push({
        acc,
        dev,
        opPriority: opPriority === -1 ? 99 : opPriority,
        sameDevFallback,
        retryPriority,
        opCount: (operatorTimesToday.get(dev.operatorId) || []).length,
        devCount: deviceTotalToday.get(dev.id) || 0,
        rand: Math.random(),
      });
    }

    if (candidates.length === 0) return false;

    // Sort priority:
    // 1) Preferred operator (guarantees 1 Sezer + 1 Emirhan per location!)
    // 2) Distinct device over same-device fallback
    // 3) Previously skipped/uncompleted emails on this location come back first
    // 4) Fewer total tasks for that device today (even spread across phones)
    // 5) Fewer total tasks for that operator today
    // 6) Random tie-breaker
    candidates.sort((a, b) => {
      if (a.opPriority !== b.opPriority) return a.opPriority - b.opPriority;
      if (a.sameDevFallback !== b.sameDevFallback) {
        return a.sameDevFallback - b.sameDevFallback;
      }
      if (a.retryPriority !== b.retryPriority) {
        return a.retryPriority - b.retryPriority;
      }
      if (a.devCount !== b.devCount) return a.devCount - b.devCount;
      if (a.opCount !== b.opCount) return a.opCount - b.opCount;
      return a.rand - b.rand;
    });

    for (const cand of candidates) {
      const opTimes = operatorTimesToday.get(cand.dev.operatorId) || [];
      const pickedMinute = pickValidMinute(locTimes, opTimes, windowMode);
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
        locationId: loc.id,
        locationName: loc.name,
        status: 'pending',
        requiresPhoto: false,
        sameDeviceFallback: cand.sameDevFallback === 1,
        completedAt: null,
      };

      generatedTasks.push(task);
      locList.push(task);
      locationTasksToday.set(loc.id, locList);

      const emailNorm = normalizeEmail(cand.acc.email);
      blockedAccountOnLoc.add(`${cand.acc.id}::${loc.id}`);
      blockedEmailOnLoc.add(`${emailNorm}::${loc.id}`);
      usedAccountsToday.add(cand.acc.id);
      usedEmailsToday.add(emailNorm);

      const dlKey = `${cand.dev.id}::${loc.id}`;
      deviceLocationCountToday.set(dlKey, (deviceLocationCountToday.get(dlKey) || 0) + 1);

      opTimes.push(pickedMinute);
      operatorTimesToday.set(cand.dev.operatorId, opTimes);
      deviceTotalToday.set(cand.dev.id, (deviceTotalToday.get(cand.dev.id) || 0) + 1);
      return true;
    }

    return false;
  };

  // For each location, ensure 2 slots:
  // Slot 1: Morning/Day (09:30 - 14:30) with Operator A
  // Slot 2: Afternoon/Evening (15:30 - 20:30) with Operator B (the OTHER operator!)
  const opIds = operators.map((o) => o.id);
  const shuffledLocations = shuffle(locations);

  for (const loc of shuffledLocations) {
    const existingForLoc = locationTasksToday.get(loc.id) || [];
    if (existingForLoc.length >= 2) continue;

    if (existingForLoc.length === 0) {
      // Alternate who gets morning vs evening across locations randomly
      const pairOrder = shuffle(opIds);
      const firstOp = pairOrder[0];
      const secondOp = pairOrder[1] || pairOrder[0];

      // Morning/Day slot -> firstOp preferred
      tryPlaceForLocation(loc, [firstOp, secondOp], 'morning');

      // Afternoon/Evening slot -> OTHER operator preferred
      const nowForLoc = locationTasksToday.get(loc.id) || [];
      const usedFirstOp = nowForLoc[0]?.operatorId;
      const otherOps = opIds.filter((id) => id !== usedFirstOp);
      tryPlaceForLocation(
        loc,
        usedFirstOp ? [...otherOps, usedFirstOp] : [secondOp, firstOp],
        'evening'
      );
    } else if (existingForLoc.length === 1) {
      const existingTask = existingForLoc[0];
      const existingMin =
        typeof existingTask.minutes === 'number'
          ? existingTask.minutes
          : parseTimeToMinutes(existingTask.time);
      const otherOps = opIds.filter((id) => id !== existingTask.operatorId);
      const targetWindow = existingMin <= MORNING_END_MIN ? 'evening' : 'morning';
      tryPlaceForLocation(loc, [...otherOps, existingTask.operatorId], targetWindow);
    }
  }

  // Apply 1-in-4 photo cadence chronologically
  applyPhotoCadence(otherDaysTasks, todayExistingTasks, generatedTasks);

  const todayAllTasks = [...todayExistingTasks, ...generatedTasks].sort(
    (a, b) =>
      (a.minutes ?? parseTimeToMinutes(a.time)) -
      (b.minutes ?? parseTimeToMinutes(b.time))
  );

  const allTasks = [...otherDaysTasks, ...todayAllTasks];

  return {
    generatedCount: generatedTasks.length,
    existingCount: todayExistingTasks.length,
    alreadyComplete: generatedTasks.length === 0 && todayExistingTasks.length > 0,
    photoCount: generatedTasks.filter((t) => t.requiresPhoto).length,
    todayTasks: todayAllTasks,
    allTasks,
  };
}

/**
 * Swaps a pending task to a different device + unused email belonging to the SAME operator.
 * The old email is released and can be assigned to this location in the future since it wasn't done.
 * Returns { swapped: boolean, reason?: string, task?: object, allTasks?: array }.
 */
export function swapTaskAccount(data, taskId) {
  const devices = data.devices || [];
  const accounts = data.accounts || [];
  const existingTasks = data.tasks || [];

  const target = existingTasks.find((t) => t.id === taskId);
  if (!target) {
    return { swapped: false, reason: 'Görev bulunamadı.' };
  }
  if (target.status === 'done') {
    return { swapped: false, reason: 'Tamamlanmış görev değiştirilemez.' };
  }

  const deviceMap = new Map(devices.map((d) => [d.id, d]));

  // Emails that already completed a review for this location (Rule 1)
  const doneEmailsOnLoc = new Set();
  for (const t of existingTasks) {
    if (t.status === 'done' && t.locationId === target.locationId) {
      doneEmailsOnLoc.add(normalizeEmail(t.accountEmail));
    }
  }

  // Emails already assigned to OTHER tasks on the same day (Rule 4)
  const otherEmailsToday = new Set();
  const otherDevicesOnLocToday = new Set();
  for (const t of existingTasks) {
    if (t.id === target.id) continue;
    if (t.date === target.date) {
      otherEmailsToday.add(normalizeEmail(t.accountEmail));
      if (t.locationId === target.locationId) {
        otherDevicesOnLocToday.add(t.deviceId);
      }
    }
  }

  const currentEmailNorm = normalizeEmail(target.accountEmail);
  const candidates = [];

  for (const acc of accounts) {
    const dev = deviceMap.get(acc.deviceId);
    if (!dev || dev.operatorId !== target.operatorId) continue;

    const emailNorm = normalizeEmail(acc.email);
    if (emailNorm === currentEmailNorm) continue; // must be a different account
    if (isAccountExcludedFromLocation(acc, target.locationId, target.locationName)) continue;
    if (doneEmailsOnLoc.has(emailNorm)) continue; // never reviewed this business before
    if (otherEmailsToday.has(emailNorm)) continue; // not used in another task today

    candidates.push({
      acc,
      dev,
      isSameDeviceAsCurrent: dev.id === target.deviceId ? 1 : 0,
      isSameDeviceOnLocToday: otherDevicesOnLocToday.has(dev.id) ? 1 : 0,
      rand: Math.random(),
    });
  }

  if (candidates.length === 0) {
    return {
      swapped: false,
      reason: 'Bu kişi için bu işletmeye uygun başka boş telefon/mail kalmadı.',
    };
  }

  // Strongly prefer a DIFFERENT phone than the unreachable current phone!
  candidates.sort((a, b) => {
    if (a.isSameDeviceAsCurrent !== b.isSameDeviceAsCurrent) {
      return a.isSameDeviceAsCurrent - b.isSameDeviceAsCurrent;
    }
    if (a.isSameDeviceOnLocToday !== b.isSameDeviceOnLocToday) {
      return a.isSameDeviceOnLocToday - b.isSameDeviceOnLocToday;
    }
    return a.rand - b.rand;
  });

  const chosen = candidates[0];
  const updatedTask = {
    ...target,
    deviceId: chosen.dev.id,
    deviceName: chosen.dev.name,
    accountId: chosen.acc.id,
    accountEmail: chosen.acc.email,
    sameDeviceFallback: chosen.isSameDeviceOnLocToday === 1,
  };

  const allTasks = existingTasks.map((t) => (t.id === taskId ? updatedTask : t));
  return {
    swapped: true,
    task: updatedTask,
    allTasks,
  };
}

/**
 * Validates that a schedule strictly obeys all rules.
 */
export function validateSchedule(allTasks, targetDate, data = null) {
  const violations = [];
  const todayTasks = allTasks.filter((t) => t.date === targetDate);

  if (data) {
    const accMap = new Map((data.accounts || []).map((a) => [a.id, a]));
    const devMap = new Map((data.devices || []).map((d) => [d.id, d]));
    for (const t of todayTasks) {
      const acc = accMap.get(t.accountId);
      if (acc && isAccountExcludedFromLocation(acc, t.locationId, t.locationName)) {
        violations.push(`Yasaklı mail-işletme ihlali: ${t.accountEmail} -> ${t.locationName}`);
      }
      if (acc && acc.deviceId !== t.deviceId) {
        violations.push(`Cihaz eşleşme ihlali: ${t.accountEmail} yanlış telefona atanmış.`);
      }
      const dev = devMap.get(t.deviceId);
      if (dev && dev.operatorId !== t.operatorId) {
        violations.push(`Operatör eşleşme ihlali: ${t.deviceName} yanlış operatöre atanmış.`);
      }
    }
  }

  // Rule 1: Email-Location ALL-TIME uniqueness against DONE tasks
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
      violations.push(`Kural 1 ihlali (aynı gün tekrar): ${t.accountEmail} -> ${t.locationName}`);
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

  // Rule 5: Time bounds [09:30, 20:30] & Operator consecutive gap >= 30m
  const byOperator = new Map();
  for (const t of todayTasks) {
    const m = t.minutes ?? parseTimeToMinutes(t.time);
    if (m < DAY_START_MIN || m > DAY_END_MIN) {
      violations.push(`Kural 5 ihlali (09:30-20:30 dışı): ${t.time}`);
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
