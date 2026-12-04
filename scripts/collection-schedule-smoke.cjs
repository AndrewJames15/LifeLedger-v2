/** Verifies scheduling against fixture data without connecting to Supabase. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const source = fs.readFileSync(path.join(__dirname, '../src/v2/services/collectionSchedule.js'));
  const { getCollectionSummary } = await import('data:text/javascript;base64,' + source.toString('base64'));
  const schedules = [
    { phase_id: 'north', day_of_week: 6, scheduled_time: '06:00:00' },
    { phase_id: 'north', day_of_week: 1, scheduled_time: '08:00:00' },
    { phase_id: 'south', day_of_week: 5, scheduled_time: '06:00:00' },
    { phase_id: 'north', day_of_week: 5, scheduled_time: '06:00:00', active: false },
    { phase_id: 'north', day_of_week: 7, scheduled_time: '06:00:00' },
    { phase_id: 'north', day_of_week: 5, scheduled_time: '25:00:00' },
  ];
  const collection = (instant, events = [], overrides = {}) => getCollectionSummary({
    now: new Date(instant), phaseId: 'north', timeZone: 'Asia/Manila', schedules, events, ...overrides,
  });
  const event = (event_type, created_at, phase_id = 'north') => ({ phase_id, event_type, created_at });
  const start = event('phase_started', '2026-12-04T22:02:00Z');
  const completed = event('phase_completed', '2026-12-04T22:24:00Z');
  const arrival = event('truck_arrived', '2026-12-04T21:59:00Z');

  const friday = collection('2026-12-04T12:00:00Z');
  assert.equal(friday.status, 'Upcoming');
  assert.equal(friday.next.relative, 'Tomorrow, 6:00 AM');
  assert.equal(friday.next.date, 'Saturday, December 5, 2026');

  const saturday = collection('2026-12-04T21:59:30Z', [arrival]);
  assert.equal(saturday.next.relative, 'Today, 6:00 AM');
  assert.equal(saturday.status, 'Upcoming');

  const collecting = collection('2026-12-04T22:06:00Z', [arrival, completed, start]);
  assert.equal(collecting.status, 'In progress');
  assert.equal(collecting.event, start);
  assert.equal(collecting.next.relative, 'In 2 days, 8:00 AM');
  const done = collection('2026-12-04T22:30:00Z', [arrival, completed, start]);
  assert.equal(done.status, 'Completed');
  assert.equal(done.event, completed);

  const sunday = collection('2026-12-05T16:00:00Z', [completed, event('phase_started', '2026-12-05T16:00:00Z', 'south')]);
  assert.equal(sunday.next.relative, 'Tomorrow, 8:00 AM');
  assert.equal(sunday.status, 'Upcoming');

  const empty = collection('2026-12-04T12:00:00Z', [], { phaseId: 'east' });
  assert.equal(empty.next, null);
  assert.equal(empty.status, null);
  assert.equal(collection('2026-12-04T12:00:00Z', [], { timeZone: 'Invalid/TimeZone' }).next.relative, 'Tomorrow, 6:00 AM');
  assert.equal(collection('2026-12-04T22:06:00Z', [start], { timeZone: 'UTC' }).next.relative, 'Tomorrow, 6:00 AM');
  console.log('PASS HOA collection schedule, phase status and subdivision time zone');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
