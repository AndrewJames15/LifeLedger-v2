import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useStore } from './store';

// How the app behaves while it's open and a notification would otherwise fire.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function ensureNotificationPermissions() {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

const at9am = (dateStr) => new Date(`${dateStr}T09:00:00`);
const daysBefore = (date, days) => { const d = new Date(date); d.setDate(d.getDate() - days); return d; };
const daysFromNow = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(9, 0, 0, 0); return d; };
const peso = (n) => '₱' + Math.round(n || 0).toLocaleString('en-PH');

async function schedule(title, body, date) {
  if (!date || date.getTime() <= Date.now()) return; // don't schedule reminders for the past
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: { date } });
  } catch (e) {
    console.warn('[LifeLedger] Could not schedule a notification:', e?.message || e);
  }
}

/**
 * Clears everything previously scheduled and rebuilds the full set from
 * current data — simpler and safer than trying to diff what changed.
 * Maps each Settings → Notifications toggle to what it actually reminds about:
 *   bills          unpaid bills, `days` before due
 *   rent           rental businesses' pending/overdue rent, `days` before due
 *   subscriptions  renewals, `days` before renewal
 *   debts          debt payments with a due date, `days` before due
 *   leases         apartment lease end, `days` before it ends
 *   business       freelance invoices with a due date, `days` before due
 *   inventory      one same-day summary if household or business stock is low
 *   groceries      one same-day nudge if the grocery list has unchecked items
 *   goals          a monthly nudge (goals have no due date to count down to)
 */
export async function rescheduleAllReminders() {
  const granted = await ensureNotificationPermissions();
  if (!granted) return;

  await Notifications.cancelAllScheduledNotificationsAsync();

  const { settings, bills, subs, debts, household, businesses, apartment, grocery, goals } = useStore.getState();
  const n = settings.notify;
  const days = settings.days || 2;

  if (n.bills) {
    for (const b of bills.filter((x) => x.status !== 'paid')) {
      await schedule('Bill due soon', `${b.name} — ${peso(b.amount)} due ${b.due}`, daysBefore(at9am(b.due), days));
    }
  }

  if (n.subscriptions) {
    for (const x of subs) {
      await schedule('Subscription renewing', `${x.name} renews ${x.renew}`, daysBefore(at9am(x.renew), days));
    }
  }

  if (n.debts) {
    for (const d of debts.filter((x) => x.remaining > 0 && x.due)) {
      await schedule('Debt payment due', `${d.name} — ${peso(d.monthly)} due ${d.due}`, daysBefore(at9am(d.due), days));
    }
  }

  if (n.leases && apartment?.leaseEnd) {
    await schedule('Lease ending soon', `${apartment.name || 'Your lease'} ends ${apartment.leaseEnd}`, daysBefore(at9am(apartment.leaseEnd), days));
  }

  if (n.rent) {
    for (const b of businesses.filter((x) => x.type === 'RENTAL')) {
      for (const r of (b.data?.rent || []).filter((x) => x.status !== 'paid')) {
        await schedule('Rent due', `${r.tenant} — ${peso(r.amount)} due ${r.due}`, daysBefore(at9am(r.due), days));
      }
    }
  }

  if (n.business) {
    for (const b of businesses.filter((x) => x.type === 'FREELANCE')) {
      for (const i of (b.data?.invoices || []).filter((x) => x.status !== 'paid' && x.due)) {
        await schedule('Invoice due', `${i.client} — ${peso(i.amount)} due ${i.due}`, daysBefore(at9am(i.due), days));
      }
    }
  }

  if (n.inventory) {
    const lowHousehold = household.filter((h) => h.qty <= h.min).length;
    const lowBiz = businesses.reduce((cnt, b) => {
      if (b.type === 'SELLING') return cnt + b.products.filter((p) => p.stock <= 4).length;
      if (b.type === 'FOOD') return cnt + (b.data?.ingredients || []).filter((i) => i.qty <= i.min).length;
      return cnt;
    }, 0);
    const total = lowHousehold + lowBiz;
    if (total > 0) await schedule('Running low on stock', `${total} item${total > 1 ? 's are' : ' is'} at or below your minimum.`, daysFromNow(1));
  }

  if (n.groceries) {
    const pending = grocery.items.filter((i) => !i.checked).length;
    if (pending > 0) await schedule('Grocery list waiting', `${pending} item${pending > 1 ? 's' : ''} still on your list.`, daysFromNow(1));
  }

  if (n.goals) {
    const open = goals.filter((g) => g.current < g.target).length;
    if (open > 0) {
      const firstOfNextMonth = new Date();
      firstOfNextMonth.setMonth(firstOfNextMonth.getMonth() + 1, 1);
      firstOfNextMonth.setHours(9, 0, 0, 0);
      await schedule('Check your savings goals', `${open} goal${open > 1 ? 's' : ''} still in progress.`, firstOfNextMonth);
    }
  }
}

// ---------------------------------------------------------------
// Watches everything a reminder could depend on and reschedules,
// debounced, whenever any of it changes. Started/stopped by App.js
// around the "data has finished loading" lifecycle.
// ---------------------------------------------------------------
const WATCH_KEYS = ['bills', 'subs', 'debts', 'household', 'businesses', 'apartment', 'grocery', 'goals', 'settings'];
let timer = null;
let unsubscribe = null;

export function watchForReminders() {
  stopWatchingReminders();
  unsubscribe = useStore.subscribe((state, prev) => {
    if (WATCH_KEYS.some((k) => state[k] !== prev[k])) {
      clearTimeout(timer);
      timer = setTimeout(() => { rescheduleAllReminders().catch(() => {}); }, 1500);
    }
  });
}

export function stopWatchingReminders() {
  if (unsubscribe) { unsubscribe(); unsubscribe = null; }
  clearTimeout(timer);
  timer = null;
}
