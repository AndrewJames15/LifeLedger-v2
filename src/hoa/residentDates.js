import { displayLocale } from '../language';

export const HOA_TIME_ZONE = 'Asia/Manila';
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function manilaDateKey(value = new Date()) {
  return new Date(new Date(value).getTime() + 8 * HOUR).toISOString().slice(0, 10);
}

export function manilaClock(value = new Date()) {
  const local = new Date(new Date(value).getTime() + 8 * HOUR);
  return { hour: local.getUTCHours(), minute: local.getUTCMinutes() };
}

export function manilaInstant(day, hour = 0, minute = 0) {
  const hh = String(hour).padStart(2, '0');
  const mm = String(minute).padStart(2, '0');
  return new Date(`${day}T${hh}:${mm}:00+08:00`).toISOString();
}

export function formatResidentDate(value, withTime = false) {
  if (!value) return '';
  const date = new Date(typeof value === 'string' && value.length === 10 ? value + 'T00:00:00+08:00' : value);
  if (!Number.isFinite(+date)) return '';
  return new Intl.DateTimeFormat(displayLocale() === 'fil-PH' ? 'fil-PH' : 'en-US', {
    timeZone: HOA_TIME_ZONE, month: 'short', day: 'numeric', year: 'numeric',
    ...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(date);
}

export function reservationDays(start, end) {
  const first = Date.parse(start);
  const last = Date.parse(end) - 1;
  if (!Number.isFinite(first) || !Number.isFinite(last) || last < first) return 0;
  return (Date.parse(manilaDateKey(last)) - Date.parse(manilaDateKey(first))) / DAY + 1;
}

export function visitorValidity(day, durationDays, now = new Date()) {
  const days = Number(durationDays);
  const today = manilaDateKey(now);
  const lastDay = manilaDateKey(new Date(+now + 30 * DAY));
  if (!day || day < today || day > lastDay) throw new Error('Choose a visit date within the next 30 days.');
  if (!Number.isInteger(days) || days < 1 || days > 7) {
    throw new Error('Choose a pass duration from 1 to 7 days.');
  }
  const midnight = Date.parse(day + 'T00:00:00+08:00');
  if (!Number.isFinite(midnight) || manilaDateKey(midnight) !== day) throw new Error('Choose a valid visit date.');
  const start = day === today ? +now : midnight;
  return {
    validFrom: new Date(start).toISOString(),
    validUntil: new Date(start + days * DAY).toISOString(),
  };
}
