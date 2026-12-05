/** Verify Resident date selections and pass windows in Philippine time. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const source = fs.readFileSync(path.join(__dirname, '../src/hoa/residentDates.js'));
  const { manilaDateKey, manilaClock, manilaInstant, formatResidentDate, reservationDays, visitorValidity } =
    await import('data:text/javascript;base64,' + source.toString('base64'));

  const now = new Date('2026-12-04T16:01:30.000Z');
  assert.equal(manilaDateKey(now), '2026-12-05');
  assert.deepEqual(manilaClock(now), { hour: 0, minute: 1 });
  assert.equal(manilaInstant('2026-12-05', 6, 15), '2026-12-04T22:15:00.000Z');
  assert.equal(formatResidentDate('2026-12-05'), 'Dec 5, 2026');
  assert.match(formatResidentDate(now, true), /Dec 5, 2026.*12:01 AM/);

  assert.equal(reservationDays(manilaInstant('2026-12-05',8),manilaInstant('2026-12-05',17)),1);
  assert.equal(reservationDays(manilaInstant('2026-12-30',8),manilaInstant('2027-01-02',17)),4);
  assert.equal(reservationDays(manilaInstant('2026-12-30',8),manilaInstant('2027-01-02')),3);
  assert.equal(reservationDays(manilaInstant('2026-12-30',8),manilaInstant('2026-12-30',7)),0);

  assert.deepEqual(visitorValidity('2026-12-05', 1, now), {
    validFrom: '2026-12-04T16:01:30.000Z', validUntil: '2026-12-05T16:01:30.000Z',
  });
  assert.deepEqual(visitorValidity('2026-12-06', 7, now), {
    validFrom: '2026-12-05T16:00:00.000Z', validUntil: '2026-12-12T16:00:00.000Z',
  });
  assert.equal(visitorValidity('2027-01-04', '4', now).validFrom, '2027-01-03T16:00:00.000Z');
  assert.throws(() => visitorValidity('2026-12-04', '4', now), /next 30 days/);
  assert.throws(() => visitorValidity('2027-01-05', '4', now), /next 30 days/);
  assert.throws(() => visitorValidity('2026-12-06', 0.25, now), /1 to 7 days/);
  assert.throws(() => visitorValidity('2026-12-06', 8, now), /1 to 7 days/);
  assert.throws(() => visitorValidity('2026-12-06', 'NaN', now), /7 days/);
  assert.throws(() => visitorValidity('2026-02-30', '4', new Date('2026-02-15T00:00:00Z')), /valid visit date/);
  console.log('[LifeLedger v2] Resident date and visitor pass timing PASS.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
