import assert from 'node:assert/strict';
import { createDefaultData } from '../server/defaultData.js';
import {
  generateDailyPlan,
  validateSchedule,
  getTodayDateString,
  MIN_SAME_LOCATION_GAP,
} from '../src/utils/scheduler.js';

const today = getTodayDateString();

// 1) Run 50 randomized trials with the real Sezer & Emirhan dataset
for (let i = 0; i < 50; i++) {
  const data = createDefaultData();
  const res = generateDailyPlan(data, today);

  // 2 locations * 2 per day = 4 tasks expected
  assert.equal(res.generatedCount, 4, `Trial ${i}: expected 4 tasks for 2 locations`);

  const check = validateSchedule(res.allTasks, today, data);
  assert.equal(check.valid, true, `Trial ${i} violated rules:\n${check.violations.join('\n')}`);

  // Verify no historical (email, location) pair is ever repeated
  const forbidden = new Set([
    'ahmetyasinsezer2@gmail.com::loc-bagcilar',
    'asezeerr@gmail.com::loc-bagcilar',
    'ali58emir1@gmail.com::loc-bagcilar',
    'esra1yalcin2@gmail.com::loc-bagcilar',
    'hefe7480@gmail.com::loc-bagcilar',
    'ddursunn75@gmail.com::loc-bagcilar',
    'ahmetyasinsezer2@gmail.com::loc-gebze',
    'asezeerr@gmail.com::loc-gebze',
    'hefe7480@gmail.com::loc-gebze',
    'ddursunn75@gmail.com::loc-gebze',
  ]);

  for (const t of res.todayTasks) {
    assert.equal(
      forbidden.has(`${t.accountEmail.toLowerCase()}::${t.locationId}`),
      false,
      `Trial ${i}: reused historical email+location ${t.accountEmail} -> ${t.locationId}`
    );
  }

  // Verify photo cadence: both Gebze (4 past non-photo) and Bağcılar (6 past non-photo)
  // should get 1 photo task today (first chronological task) and 1 normal task
  const gebzeToday = res.todayTasks.filter((t) => t.locationId === 'loc-gebze');
  const bagcilarToday = res.todayTasks.filter((t) => t.locationId === 'loc-bagcilar');
  assert.equal(gebzeToday.filter((t) => t.requiresPhoto).length, 1, 'Gebze should have 1 photo task today');
  assert.equal(bagcilarToday.filter((t) => t.requiresPhoto).length, 1, 'Bagcilar should have 1 photo task today');

  // Verify distinct devices per location when plenty of devices are available
  assert.notEqual(gebzeToday[0].deviceId, gebzeToday[1].deviceId, 'Gebze should use 2 different phones');
  assert.notEqual(bagcilarToday[0].deviceId, bagcilarToday[1].deviceId, 'Bagcilar should use 2 different phones');
}

// 2) Test brand new location added -> 1 in 4 photo cadence across 2 consecutive days (4 tasks total)
{
  const data = createDefaultData();
  data.locations.push({ id: 'loc-new', name: 'Yeni Çekici Test', note: '' });

  const day1 = generateDailyPlan(data, '2026-12-10');
  day1.todayTasks.forEach((t) => {
    t.status = 'done';
  });

  const day2 = generateDailyPlan({ ...data, tasks: day1.allTasks }, '2026-12-11');
  const newLocAll = day2.allTasks.filter((t) => t.locationId === 'loc-new');
  assert.equal(newLocAll.length, 4, 'New location should have 4 tasks over 2 days');
  assert.equal(
    newLocAll.filter((t) => t.requiresPhoto).length,
    1,
    'Exactly 1 of 4 reviews on a brand-new location must require a photo'
  );
  assert.equal(newLocAll[3].requiresPhoto, true, '4th chronological review must be photo');
}

// 3) Test forced same-device fallback when only 1 phone has 2 unused emails for a location
{
  const tightData = {
    operators: [{ id: 'op-1', name: 'Sezer' }],
    devices: [{ id: 'dev-only', name: 'Tek Telefon', operatorId: 'op-1' }],
    accounts: [
      { id: 'a1', email: 'm1@gmail.com', deviceId: 'dev-only' },
      { id: 'a2', email: 'm2@gmail.com', deviceId: 'dev-only' },
    ],
    locations: [{ id: 'loc-1', name: 'Tek İşletme' }],
    tasks: [],
  };
  const res = generateDailyPlan(tightData, today);
  assert.equal(res.generatedCount, 2, 'Should allow same-device fallback when no other phone available');
  assert.equal(
    Math.abs(res.todayTasks[1].minutes - res.todayTasks[0].minutes) >= MIN_SAME_LOCATION_GAP,
    true,
    'Fallback tasks on same phone must still be >= 3.5 hours apart (different time slots)'
  );
  const check = validateSchedule(res.allTasks, today, tightData);
  assert.equal(check.valid, true, check.violations.join('\n'));
}

console.log('✅ All 52 scheduling, real-data, 1-in-4 photo & fallback tests passed!');
