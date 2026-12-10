import assert from 'node:assert/strict';
import { createDefaultData } from '../server/defaultData.js';
import { generateDailyPlan, validateSchedule, getTodayDateString } from '../src/utils/scheduler.js';

const today = getTodayDateString();

// Run 50 randomized trials to guarantee all 4 rules always hold
for (let i = 0; i < 50; i++) {
  const data = createDefaultData();
  const res = generateDailyPlan(data, today);

  assert.ok(res.generatedCount > 0, `Trial ${i}: expected generated tasks > 0`);
  const check = validateSchedule(res.allTasks, today);
  assert.equal(
    check.valid,
    true,
    `Trial ${i} violated rules:\n${check.violations.join('\n')}`
  );

  // Verify Rule 1 against seeded historical done tasks
  const forbidden = new Set(['dev-1::loc-1', 'dev-4::loc-1', 'dev-2::loc-2']);
  for (const t of res.todayTasks) {
    assert.equal(
      forbidden.has(`${t.deviceId}::${t.locationId}`),
      false,
      `Trial ${i}: reused historical device-location pair ${t.deviceId}::${t.locationId}`
    );
  }
}

// Test preserving already-done tasks on the same day when regenerating
const dataWithDone = createDefaultData();
const firstRun = generateDailyPlan(dataWithDone, today);
firstRun.todayTasks[0].status = 'done';
firstRun.todayTasks[0].completedAt = new Date().toISOString();

const secondRun = generateDailyPlan(
  { ...dataWithDone, tasks: firstRun.allTasks },
  today
);
const checkSecond = validateSchedule(secondRun.allTasks, today);
assert.equal(
  checkSecond.valid,
  true,
  `Regeneration violated rules:\n${checkSecond.violations.join('\n')}`
);
assert.equal(secondRun.preservedDoneCount, 1, 'Should preserve today done task');

console.log('✅ All 51 scheduling rule tests passed with 0 violations!');
