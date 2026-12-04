const DAY_MS = 24 * 60 * 60 * 1000;
const DEFAULT_TIME_ZONE = 'Asia/Manila';
const COLLECTION_STATUS = { phase_started: 'In progress', phase_completed: 'Completed' };

export function collectionTimeZone(timeZone) {
  try {
    return new Intl.DateTimeFormat('en-PH', { timeZone: timeZone || DEFAULT_TIME_ZONE }).resolvedOptions().timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

function localClockFormatter(timeZone) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone, year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric', hourCycle: 'h23',
  });
}

// Represent calendar days and scheduled times in the HOA's local wall clock.
function localClock(formatter, instant) {
  const parts = Object.fromEntries(formatter.formatToParts(instant).map(({ type, value }) => [type, Number(value)]));
  const day = Date.UTC(parts.year, parts.month - 1, parts.day);
  return { day, timestamp: day + (parts.hour * 3600 + parts.minute * 60 + parts.second) * 1000 };
}

function scheduleTime(value) {
  const time = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/.exec(value || '');
  if (!time) return null;
  const [, hour, minute, second = '0'] = time;
  if (+hour > 23 || +minute > 59 || +second > 59) return null;
  return (+hour * 3600 + +minute * 60 + +second) * 1000;
}

export function collectionTimeLabel(date, timeZone = 'UTC') {
  return new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).format(date);
}

export function getCollectionSummary({ schedules = [], events = [], phaseId, timeZone, now = new Date() }) {
  if (!phaseId) return { next: null, status: null, event: null };
  const zone = collectionTimeZone(timeZone);
  const clock = localClockFormatter(zone);
  const today = localClock(clock, now);
  const weekday = new Date(today.day).getUTCDay();
  let next = null;

  for (const row of schedules) {
    if (row.phase_id !== phaseId || row.active === false) continue;
    const dayOfWeek = row.day_of_week;
    const time = scheduleTime(row.scheduled_time);
    if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6 || time === null) continue;
    let daysAway = (dayOfWeek - weekday + 7) % 7;
    let timestamp = today.day + daysAway * DAY_MS + time;
    if (timestamp < today.timestamp) {
      daysAway += 7;
      timestamp += 7 * DAY_MS;
    }
    if (!next || timestamp < next.timestamp) {
      const relativeDay = daysAway === 0 ? 'Today' : daysAway === 1 ? 'Tomorrow' : `In ${daysAway} days`;
      next = {
        timestamp,
        relative: `${relativeDay}, ${collectionTimeLabel(timestamp)}`,
        date: new Intl.DateTimeFormat('en-US', {
          timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
        }).format(timestamp),
      };
    }
  }

  const event = events.filter(row => {
    const instant = row.created_at && new Date(row.created_at);
    return row.phase_id === phaseId && Object.hasOwn(COLLECTION_STATUS, row.event_type) &&
      instant && Number.isFinite(+instant) && instant <= now && localClock(clock, instant).day === today.day;
  }).sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))[0] || null;

  return {
    next,
    status: event ? COLLECTION_STATUS[event.event_type] : next ? 'Upcoming' : null,
    event,
    timeZone: zone,
  };
}
