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

/** Simplified Finance: only savings-goal reminders are active.
 * Historical bills, subscriptions, business and apartment entries remain
 * stored but no longer schedule local notifications for removed modules.
 */
export async function rescheduleAllReminders() {
  // Remove old local reminders for modules that are no longer shown.
  await Notifications.cancelAllScheduledNotificationsAsync();
  const {settings,goals=[]}=useStore.getState();
  if(!settings.notify?.goals)return;
  const open=goals.filter(g=>Number(g.current||0)<Number(g.target||0)).length;
  if(!open)return;
  const granted=await ensureNotificationPermissions();
  if(!granted)return;
  const firstOfNextMonth=new Date();
  firstOfNextMonth.setMonth(firstOfNextMonth.getMonth()+1,1);
  firstOfNextMonth.setHours(9,0,0,0);
  await schedule('Check your savings goals',`${open} goal${open>1?'s':''} still in progress.`,firstOfNextMonth);
}

// ---------------------------------------------------------------
// Watches everything a reminder could depend on and reschedules,
// debounced, whenever any of it changes. Started/stopped by App.js
// around the "data has finished loading" lifecycle.
// ---------------------------------------------------------------
const WATCH_KEYS = ['goals', 'settings'];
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
