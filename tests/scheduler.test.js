import assert from 'node:assert/strict';
import { createDefaultData } from '../server/defaultData.js';
import {
  generateDailyPlan,
  swapTaskAccount,
  validateSchedule,
  getTodayDateString,
  DAY_END_MIN,
  MORNING_END_MIN,
  EVENING_START_MIN,
  MIN_SAME_LOCATION_GAP,
} from '../src/utils/scheduler.js';

const testDate = '2026-12-11';

// 1) Test 04:00 AM day cutoff
assert.equal(
  getTodayDateString(new Date('2026-12-11T03:59:00')),
  '2026-12-10',
  'Before 04:00 AM should still be previous operational day'
);
assert.equal(
  getTodayDateString(new Date('2026-12-11T04:00:00')),
  '2026-12-11',
  'At 04:00 AM should roll over to new operational day'
);

// 2) Run 40 trials with 4 locations: verify N tasks for Sezer, N tasks for Emirhan,
//    Morning vs Evening split, <= 20:30 cap, and 100% rule compliance
for (let i = 0; i < 40; i++) {
  const data = createDefaultData();
  data.locations.push(
    { id: 'loc-3', name: 'Tuzla Çekici', note: '' },
    { id: 'loc-4', name: 'Pendik Çekici', note: '' }
  );

  const res = generateDailyPlan(data, testDate);
  assert.equal(res.generatedCount, 8, '4 locations should produce 8 daily tasks');

  const sezerTasks = res.todayTasks.filter((t) => t.operatorId === 'op-sezer');
  const emirhanTasks = res.todayTasks.filter((t) => t.operatorId === 'op-emirhan');
  assert.equal(sezerTasks.length, 4, 'Sezer should get 4 tasks for 4 locations');
  assert.equal(emirhanTasks.length, 4, 'Emirhan should get 4 tasks for 4 locations');

  // Every task must be <= 20:30
  for (const t of res.todayTasks) {
    assert.ok(t.minutes <= DAY_END_MIN, `Task ${t.time} exceeded 20:30`);
  }

  // Every location must have 1 Sezer + 1 Emirhan, and 1 morning + 1 evening
  for (const loc of data.locations) {
    const locTasks = res.todayTasks
      .filter((t) => t.locationId === loc.id)
      .sort((a, b) => a.minutes - b.minutes);
    assert.equal(locTasks.length, 2);
    assert.notEqual(locTasks[0].operatorId, locTasks[1].operatorId, 'Must be 1 Sezer + 1 Emirhan');
    assert.ok(locTasks[0].minutes <= MORNING_END_MIN, 'First slot should be morning/day');
    assert.ok(locTasks[1].minutes >= EVENING_START_MIN, 'Second slot should be afternoon/evening');
    assert.ok(locTasks[1].minutes - locTasks[0].minutes >= MIN_SAME_LOCATION_GAP);
  }

  const check = validateSchedule(res.allTasks, testDate, data);
  assert.equal(check.valid, true, check.violations.join('\n'));
}

// 3) Locked daily plan: clicking "Planı Oluştur" again on the same day must NOT change existing tasks!
{
  const data = createDefaultData();
  const first = generateDailyPlan(data, testDate);
  const second = generateDailyPlan({ ...data, tasks: first.allTasks }, testDate);
  assert.equal(second.generatedCount, 0, 'Must not regenerate when day is already planned');
  assert.equal(second.alreadyComplete, true);
  assert.deepEqual(second.todayTasks, first.todayTasks, 'Tasks must remain identical');

  // Adding a 3rd location mid-day should ONLY generate 2 tasks for the new location, keeping first 4 locked!
  const withThird = {
    ...data,
    locations: [...data.locations, { id: 'loc-3', name: 'Yeni İşletme', note: '' }],
    tasks: first.allTasks,
  };
  const third = generateDailyPlan(withThird, testDate);
  assert.equal(third.generatedCount, 2, 'Should only add 2 tasks for the newly added business');
  for (const orig of first.todayTasks) {
    const kept = third.todayTasks.find((t) => t.id === orig.id);
    assert.ok(kept, 'Original task must be preserved untouched');
    assert.equal(kept.accountEmail, orig.accountEmail);
    assert.equal(kept.time, orig.time);
  }
}

// 4) Swap ("Değiştir") test: swaps to a DIFFERENT phone + unused email of the same operator,
//    and the released old email remains eligible for future days!
{
  const data = createDefaultData();
  const first = generateDailyPlan(data, testDate);
  const taskToSwap = first.todayTasks.find((t) => t.operatorId === 'op-emirhan');
  const swapRes = swapTaskAccount({ ...data, tasks: first.allTasks }, taskToSwap.id);
  assert.equal(swapRes.swapped, true);
  assert.equal(swapRes.task.operatorId, taskToSwap.operatorId, 'Same operator');
  assert.equal(swapRes.task.time, taskToSwap.time, 'Same time preserved');
  assert.notEqual(swapRes.task.accountEmail, taskToSwap.accountEmail, 'Different email');
  assert.notEqual(swapRes.task.deviceId, taskToSwap.deviceId, 'Should pick a different phone');
  const check = validateSchedule(swapRes.allTasks, testDate, data);
  assert.equal(check.valid, true, check.violations.join('\n'));
}

// 5) Uncompleted (pending) task from yesterday releases email so it CAN be assigned again!
{
  const tight = {
    operators: [{ id: 'op-1', name: 'Sezer' }],
    devices: [{ id: 'dev-1', name: 'Tel 1', operatorId: 'op-1' }],
    accounts: [{ id: 'acc-1', email: 'tek@gmail.com', deviceId: 'dev-1' }],
    locations: [{ id: 'loc-1', name: 'Tek İşletme' }],
    tasks: [
      {
        id: 'old-pending',
        date: '2026-12-10',
        time: '11:00',
        minutes: 660,
        operatorId: 'op-1',
        operatorName: 'Sezer',
        deviceId: 'dev-1',
        deviceName: 'Tel 1',
        accountId: 'acc-1',
        accountEmail: 'tek@gmail.com',
        locationId: 'loc-1',
        locationName: 'Tek İşletme',
        status: 'pending', // NEVER DONE!
      },
    ],
  };
  const nextDay = generateDailyPlan(tight, '2026-12-11');
  assert.equal(nextDay.generatedCount, 1, 'Pending/skipped email from previous day must be reusable');
}

// 6) gebzecekicitr@gmail.com must NEVER be assigned to Gebze faruk abi çekici (even when it is the ONLY account!)
{
  const excludedOnly = {
    operators: [{ id: 'op-emirhan', name: 'Emirhan' }],
    devices: [{ id: 'dev-e1', name: 'iPhone', operatorId: 'op-emirhan' }],
    accounts: [
      {
        id: 'acc-e1-9',
        email: 'gebzecekicitr@gmail.com',
        deviceId: 'dev-e1',
        excludedLocationIds: ['loc-gebze'],
      },
    ],
    locations: [
      { id: 'loc-gebze', name: 'Gebze faruk abi çekici', note: '' },
      { id: 'loc-bagcilar', name: 'Bağcılar çekici', note: '' },
    ],
    tasks: [],
  };
  const res = generateDailyPlan(excludedOnly, testDate);
  assert.equal(
    res.todayTasks.some((t) => t.locationId === 'loc-gebze'),
    false,
    'gebzecekicitr@gmail.com must NEVER be assigned to Gebze faruk abi çekici'
  );
  assert.equal(
    res.todayTasks.some((t) => t.locationId === 'loc-bagcilar'),
    true,
    'gebzecekicitr@gmail.com can still review other locations like Bağcılar çekici'
  );
}

console.log('✅ All 47 upgraded scheduler, exclusion, 04:00 cutoff, 20:30 cap, lock, swap & reuse tests passed!');
