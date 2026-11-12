import { create } from 'zustand';
import { Q } from '@nozbe/watermelondb';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { database } from './db';
import { runSync } from './db/sync';
import { pullExtras, pushExtras, deleteExtras, startExtrasSyncListeners, stopExtrasSyncListeners } from './extrasSync';

const uid = (p) => p + Math.random().toString(36).slice(2, 8);

// ---------------------------------------------------------------
// LOCAL PERSISTENCE for everything NOT backed by WatermelonDB.
// These modules don't sync across devices (yet) — see README's
// "Sync scope" — but they do now survive the app being closed and
// reopened, which they didn't before. Scoped per signed-in user so
// a second account on the same device never sees the first one's data.
// ---------------------------------------------------------------
const EXTRA_KEYS = ['goals', 'businesses', 'activeBizId', 'budgets', 'subs', 'debts', 'household', 'checklists', 'apartment', 'settings'];
const extrasKey = (userId) => `lifeledger:extras:${userId}`;
const applyExtras = (set, payload) => {
  const patch = {};
  EXTRA_KEYS.forEach((k) => { if (k in payload) patch[k] = payload[k]; });
  set(patch);
};
const today = () => new Date().toISOString().slice(0, 10);

export const TEMPLATES = {
  Blank: [],
  'Moving out': ['Find apartment', 'Compare rent', 'Prepare deposit', 'Sign lease', 'Set up electricity', 'Set up internet', 'Buy furniture', 'Buy kitchen supplies'],
  'First job': ['Create budget', 'Track salary', 'Set emergency fund', 'Track deductions', 'Set savings goal', 'Track transportation'],
  'Starting a business': ['Define products/services', 'Calculate costs', 'Set pricing', 'Track inventory', 'Track sales', 'Track expenses', 'Calculate profit'],
  'Move-in': ['Photograph apartment', 'Record existing damage', 'Check electricity meter', 'Check water meter', 'Check locks', 'Check appliances', 'Upload contract', 'Set up utilities'],
};
const mkList = (name, items, done = 0) => ({ id: uid('c'), name, items: items.map((label, i) => ({ id: uid('ci'), label, done: i < done })) });

export const BIZ_TYPES = {
  SELLING: { icon: '🛍️', label: 'Selling Products', desc: 'Products, stock, sales' },
  FOOD: { icon: '🍳', label: 'Food Business', desc: 'Menu, ingredients, orders' },
  RENTAL: { icon: '🏠', label: 'Rental Property', desc: 'Long-term units or short-term stays' },
  SERVICE: { icon: '🧰', label: 'Service Business', desc: 'Bookings, service fees' },
  FREELANCE: { icon: '💻', label: 'Freelance / Digital', desc: 'Clients, invoices' },
  OTHER: { icon: '📦', label: 'Other Business', desc: 'General tracking' },
};

// ---------------------------------------------------------------
// SYNC SCOPE: accounts, txns, bills and grocery below are backed
// by WatermelonDB (src/db) and pushed/pulled through Supabase.
// Everything past "IN-MEMORY MODULES" is unchanged from before —
// still plain Zustand state, not yet persisted. See README.
// ---------------------------------------------------------------

const accCol = () => database.get('accounts');
const txnCol = () => database.get('transactions');
const billCol = () => database.get('bills');
const listCol = () => database.get('grocery_lists');
const itemCol = () => database.get('grocery_items');
const historyCol = () => database.get('payment_history');

const toAccount = (r) => ({ id: r.id, name: r.name, type: r.accountType, balance: r.balance });
const toTxn = (r) => ({ id: r.id, type: r.kind, desc: r.description, amount: r.amount, cat: r.category, date: r.occurredOn, accountId: r.accountId });
const toBill = (r) => ({ id: r.id, name: r.name, amount: r.amount, due: r.dueDate, freq: r.frequency, status: r.status });
const toItem = (r) => ({ id: r.id, name: r.name, est: r.estimatedPrice, qty: r.quantity, checked: r.checked });
const toList = (r) => ({ id: r.id, name: r.name, budget: r.budget, status: r.status, totalSpent: r.totalSpent || 0, txnId: r.txnId, completedOn: r.completedOn, createdAt: r.createdAt });
const toHistory = (r) => ({ id: r.id, kind: r.kind, sourceId: r.sourceId, sourceName: r.sourceName, amount: r.amount, date: r.paidDate, txnId: r.txnId });

/** Returns the one list with status 'active', creating a blank one if none exists (fresh install, or the last active list was deleted). */
async function ensureActiveGroceryList() {
  const existing = await listCol().query(Q.where('status', 'active')).fetch();
  if (existing.length) return existing[0];
  let created;
  await database.write(async () => {
    created = await listCol().create((l) => { l.name = 'Grocery Trip'; l.budget = 2500; l.status = 'active'; l.totalSpent = 0; l.createdAt = Date.now(); l.updatedAt = Date.now(); });
  });
  return created;
}

export const useStore = create((set, get) => ({
  hydrated: false,
  accounts: [],
  txns: [],
  bills: [],
  // lists: every grocery list (active + history), newest first. viewingId: which
  // one's items are currently loaded below (defaults to the active/current list).
  // active: a lightweight summary of the current trip specifically, independent of
  // what's being viewed — Home/Insights/Life Cost read this, not `items`.
  grocery: { lists: [], viewingId: null, items: [], active: null },
  paymentHistory: [], // every bill/debt payment ever made, newest first — see payBill/payDebt

  /** Call once after the user is authenticated: loads whatever's on this device (nothing, on a fresh install), then pulls anything already saved to their account. */
  loadLocal: async (userId) => {
    set({ hydrated: false }); // important when switching between accounts on the same device — see App.js
    await Promise.all([get().refreshCore(), get().loadExtras(userId)]);
    set({ hydrated: true });
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Reads goals/businesses/budgets/etc. back from AsyncStorage for this user. Safe no-op if nothing's been saved yet. */
  /**
   * Loads the local cache first (instant, works offline), then checks the
   * cloud copy and adopts it instead if it's newer — e.g. you added a
   * business on your phone, then opened the app on a tablet.
   */
  loadExtras: async (userId) => {
    if (!userId) return;
    let local = null; // { payload, updatedAt } | null
    try {
      const raw = await AsyncStorage.getItem(extrasKey(userId));
      if (raw) {
        const parsed = JSON.parse(raw);
        local = parsed?.payload ? parsed : { payload: parsed, updatedAt: 0 }; // tolerate the old pre-sync local-only format
      }
    } catch (e) {
      console.warn('[LifeLedger] Could not read saved data from this device:', e?.message || e);
    }
    if (local?.payload) applyExtras(set, local.payload);

    try {
      const remote = await pullExtras(userId);
      if (remote && remote.updatedAt > (local?.updatedAt || 0)) {
        applyExtras(set, remote.payload);
        await AsyncStorage.setItem(extrasKey(userId), JSON.stringify(remote));
      } else if (!remote && local?.payload) {
        // Nothing in the cloud yet (first sync since this feature shipped) — push what we have locally.
        pushExtras(userId, local.payload, local.updatedAt || Date.now()).catch(() => {});
      }
    } catch {
      // offline — the local copy we already applied is good enough for now
    }
  },

  /** Re-reads the four offline-synced tables from WatermelonDB into this store. */
  refreshCore: async () => {
    const [accounts, txns, bills, allLists, history] = await Promise.all([
      accCol().query().fetch(),
      txnCol().query(Q.sortBy('occurred_on', Q.desc)).fetch(),
      billCol().query().fetch(),
      listCol().query(Q.sortBy('created_at', Q.desc)).fetch(),
      historyCol().query(Q.sortBy('paid_date', Q.desc)).fetch(),
    ]);
    let lists = allLists;
    let active = lists.find((l) => l.status === 'active');
    if (!active) {
      active = await ensureActiveGroceryList();
      lists = await listCol().query(Q.sortBy('created_at', Q.desc)).fetch();
    }
    const prevViewing = get().grocery.viewingId;
    const viewingId = prevViewing && lists.some((l) => l.id === prevViewing) ? prevViewing : active.id;
    const items = await itemCol().query(Q.where('list_id', viewingId)).fetch();
    // Separate from `items` (whatever's being *viewed*, which could be history) — Home/Insights/Life
    // Cost always need the *current* trip's numbers regardless of what the Grocery screen is showing.
    const activeItems = viewingId === active.id ? items : await itemCol().query(Q.where('list_id', active.id)).fetch();
    const activeSpent = activeItems.filter((i) => i.checked).reduce((s, i) => s + i.estimatedPrice * i.quantity, 0);
    const activePending = activeItems.some((i) => !i.checked);
    set({
      accounts: accounts.map(toAccount),
      txns: txns.map(toTxn),
      bills: bills.map(toBill),
      grocery: {
        lists: lists.map(toList), viewingId, items: items.map(toItem),
        active: { id: active.id, budget: active.budget, spent: activeSpent, hasPending: activePending },
      },
      paymentHistory: history.map(toHistory),
    });
  },

  // ---- core actions (write to WatermelonDB, refresh, sync in background) ----
  addAccount: async ({ name, type, balance }) => {
    await database.write(async () => {
      await accCol().create((a) => { a.name = name; a.accountType = type || 'cash'; a.balance = Number(balance) || 0; a.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  updateAccount: async (acc, { name, type, balance }) => {
    await database.write(async () => {
      const rec = await accCol().find(acc.id);
      await rec.update((a) => { a.name = name; if (type) a.accountType = type; a.balance = Number(balance); a.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  addTxn: async ({ type, desc, amount, cat, accountId }) => {
    await database.write(async () => {
      let target = get().accounts.find((a) => a.id === accountId) || get().accounts[0];
      // Nothing to attach this to yet (brand-new account, no accounts added) — quietly
      // create a starting "Cash" account rather than blocking on a setup step.
      if (!target) {
        const created = await accCol().create((a) => { a.name = 'Cash'; a.accountType = 'cash'; a.balance = 0; a.updatedAt = Date.now(); });
        target = { id: created.id };
      }
      await txnCol().create((r) => {
        r.accountId = target.id; r.kind = type; r.amount = amount; r.category = cat || 'Other'; r.description = desc; r.occurredOn = today(); r.updatedAt = Date.now();
      });
      const rec = await accCol().find(target.id);
      await rec.update((a) => { a.balance = a.balance + (type === 'income' ? amount : -amount); a.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Reverses the old transaction's effect on its account, then applies the new one (possibly to a different account). */
  updateTxn: async (txn, { type, desc, amount, cat, accountId }) => {
    const newAccId = accountId || txn.accountId || get().accounts[0]?.id;
    await database.write(async () => {
      const rec = await txnCol().find(txn.id);
      await rec.update((r) => { r.kind = type; r.amount = amount; r.category = cat || 'Other'; r.description = desc; r.updatedAt = Date.now(); });

      // reverse old effect on its original account
      try {
        const oldAcc = await accCol().find(rec.accountId);
        await oldAcc.update((a) => { a.balance = a.balance - (txn.type === 'income' ? txn.amount : -txn.amount); a.updatedAt = Date.now(); });
      } catch { /* original account may have been renamed/removed */ }

      // apply new effect on the (possibly new) account
      if (newAccId) {
        const newAcc = await accCol().find(newAccId);
        await newAcc.update((a) => { a.balance = a.balance + (type === 'income' ? amount : -amount); a.updatedAt = Date.now(); });
        if (newAccId !== rec.accountId) await rec.update((r) => { r.accountId = newAccId; });
      }
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  deleteTxn: async (txn) => {
    await database.write(async () => {
      try {
        const acc = await accCol().find(txn.accountId);
        await acc.update((a) => { a.balance = a.balance - (txn.type === 'income' ? txn.amount : -txn.amount); a.updatedAt = Date.now(); });
      } catch { /* account already gone */ }
      const rec = await txnCol().find(txn.id);
      await rec.markAsDeleted();
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  addBill: async (b) => {
    await database.write(async () => {
      await billCol().create((r) => { r.name = b.name; r.amount = b.amount; r.dueDate = b.due; r.frequency = b.freq || 'Monthly'; r.status = 'unpaid'; r.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  updateBill: async (bill, { name, amount, due, freq }) => {
    await database.write(async () => {
      const rec = await billCol().find(bill.id);
      await rec.update((b) => { b.name = name; b.amount = amount; b.dueDate = due; b.frequency = freq || 'Monthly'; b.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  deleteBill: async (bill) => {
    await database.write(async () => {
      const rec = await billCol().find(bill.id);
      await rec.markAsDeleted();
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /**
   * Marks a bill paid for real: creates an expense transaction (so the
   * paid account's balance actually reflects it — it didn't before) and a
   * permanent payment_history row, then flips the bill's status.
   */
  payBill: async (bill, { amount, date, accountId }) => {
    const amt = Number(amount) || bill.amount;
    const payDate = date || today();
    await database.write(async () => {
      let acc = get().accounts.find((a) => a.id === accountId) || get().accounts[0];
      if (!acc) {
        const created = await accCol().create((a) => { a.name = 'Cash'; a.accountType = 'cash'; a.balance = 0; a.updatedAt = Date.now(); });
        acc = { id: created.id };
      }
      const txn = await txnCol().create((r) => {
        r.accountId = acc.id; r.kind = 'expense'; r.amount = amt; r.category = 'Bills'; r.description = `Paid: ${bill.name}`; r.occurredOn = payDate; r.updatedAt = Date.now();
      });
      const accRec = await accCol().find(acc.id);
      await accRec.update((a) => { a.balance = a.balance - amt; a.updatedAt = Date.now(); });

      await historyCol().create((h) => {
        h.kind = 'bill'; h.sourceId = bill.id; h.sourceName = bill.name; h.amount = amt; h.paidDate = payDate; h.txnId = txn.id; h.createdAt = Date.now(); h.updatedAt = Date.now();
      });

      const billRec = await billCol().find(bill.id);
      await billRec.update((b) => { b.status = 'paid'; b.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Undoes the most recent payment for this bill — reverses its linked transaction and removes the history row. */
  unpayBill: async (bill) => {
    await database.write(async () => {
      const payments = await historyCol().query(Q.where('source_id', bill.id), Q.where('kind', 'bill'), Q.sortBy('paid_date', Q.desc)).fetch();
      const last = payments[0];
      if (last) {
        if (last.txnId) {
          try {
            const txnRec = await txnCol().find(last.txnId);
            const accRec = await accCol().find(txnRec.accountId);
            await accRec.update((a) => { a.balance = a.balance + txnRec.amount; a.updatedAt = Date.now(); }); // reverse the expense
            await txnRec.markAsDeleted();
          } catch { /* the transaction or its account was already removed some other way */ }
        }
        await last.markAsDeleted();
      }
      const billRec = await billCol().find(bill.id);
      await billRec.update((b) => { b.status = 'unpaid'; b.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Same idea for debts: a real transaction + history row, plus updates the debt's remaining balance (still in-memory/local — see README's Sync scope). */
  payDebt: async (debt, { amount, date, accountId }) => {
    const amt = Number(amount) || debt.monthly;
    const payDate = date || today();
    await database.write(async () => {
      let acc = get().accounts.find((a) => a.id === accountId) || get().accounts[0];
      if (!acc) {
        const created = await accCol().create((a) => { a.name = 'Cash'; a.accountType = 'cash'; a.balance = 0; a.updatedAt = Date.now(); });
        acc = { id: created.id };
      }
      const txn = await txnCol().create((r) => {
        r.accountId = acc.id; r.kind = 'expense'; r.amount = amt; r.category = 'Debt'; r.description = `Payment: ${debt.name}`; r.occurredOn = payDate; r.updatedAt = Date.now();
      });
      const accRec = await accCol().find(acc.id);
      await accRec.update((a) => { a.balance = a.balance - amt; a.updatedAt = Date.now(); });

      await historyCol().create((h) => {
        h.kind = 'debt'; h.sourceId = debt.id; h.sourceName = debt.name; h.amount = amt; h.paidDate = payDate; h.txnId = txn.id; h.createdAt = Date.now(); h.updatedAt = Date.now();
      });
    });
    get().patchIn('debts', debt.id, { remaining: Math.max(0, debt.remaining - amt), payments: (debt.payments || 0) + 1 });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  toggleGrocery: async (id) => {
    await database.write(async () => {
      const rec = await itemCol().find(id);
      await rec.update((i) => { i.checked = !i.checked; i.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  uncheckAll: async () => {
    const items = get().grocery.items;
    await database.write(async () => {
      for (const it of items) {
        const rec = await itemCol().find(it.id);
        await rec.update((i) => { i.checked = false; i.updatedAt = Date.now(); });
      }
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  addGroceryItem: async (it) => {
    const listId = get().grocery.viewingId;
    await database.write(async () => {
      await itemCol().create((r) => { r.listId = listId; r.name = it.name; r.estimatedPrice = it.est; r.quantity = it.qty || 1; r.checked = false; r.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  updateGroceryItem: async (item, { name, est, qty }) => {
    await database.write(async () => {
      const rec = await itemCol().find(item.id);
      await rec.update((i) => { i.name = name; i.estimatedPrice = est; i.quantity = qty || 1; i.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  deleteGroceryItem: async (item) => {
    await database.write(async () => {
      const rec = await itemCol().find(item.id);
      await rec.markAsDeleted();
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  setGroceryBudget: async (budget) => {
    const listId = get().grocery.viewingId;
    await database.write(async () => {
      const rec = await listCol().find(listId);
      await rec.update((l) => { l.budget = budget; l.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Switches which list's items are shown, without changing which list is "active" (current). */
  switchGroceryList: async (listId) => {
    const items = await itemCol().query(Q.where('list_id', listId)).fetch();
    set((s) => ({ grocery: { ...s.grocery, viewingId: listId, items: items.map(toItem) } }));
  },

  /**
   * Finishes the current trip: records what was actually spent as a real expense
   * transaction (so groceries count toward the month's spending, Insights and Budget),
   * stores that total on the list, moves it into history, and starts a fresh list
   * with the same budget. `amount` is editable because the receipt total often
   * differs from the estimated prices.
   */
  finishGroceryTrip: async ({ amount, date, accountId, category }) => {
    const list = get().grocery.lists.find((l) => l.status === 'active');
    if (!list) return;
    const amt = Number(amount) || 0;
    const doneOn = date || today();
    let created;
    await database.write(async () => {
      let txnId = null;
      if (amt > 0) {
        let acc = get().accounts.find((a) => a.id === accountId) || get().accounts[0];
        if (!acc) {
          const c = await accCol().create((a) => { a.name = 'Cash'; a.accountType = 'cash'; a.balance = 0; a.updatedAt = Date.now(); });
          acc = { id: c.id };
        }
        const txn = await txnCol().create((r) => {
          r.accountId = acc.id; r.kind = 'expense'; r.amount = amt; r.category = category || 'Groceries'; r.description = `Groceries: ${list.name}`; r.occurredOn = doneOn; r.updatedAt = Date.now();
        });
        txnId = txn.id;
        const accRec = await accCol().find(acc.id);
        await accRec.update((a) => { a.balance = a.balance - amt; a.updatedAt = Date.now(); });
      }
      const rec = await listCol().find(list.id);
      await rec.update((l) => { l.status = 'completed'; l.totalSpent = amt; l.txnId = txnId; l.completedOn = doneOn; l.updatedAt = Date.now(); });
      created = await listCol().create((l) => {
        l.name = 'Grocery Trip'; l.budget = list.budget; l.status = 'active'; l.totalSpent = 0; l.createdAt = Date.now(); l.updatedAt = Date.now();
      });
    });
    set((s) => ({ grocery: { ...s.grocery, viewingId: created.id } }));
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  renameGroceryList: async (listId, name) => {
    await database.write(async () => {
      const rec = await listCol().find(listId);
      await rec.update((l) => { l.name = name; l.updatedAt = Date.now(); });
    });
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  /** Deletes a list and its items. If it was the active one, refreshCore creates a fresh active list automatically. */
  deleteGroceryList: async (listId) => {
    await database.write(async () => {
      const items = await itemCol().query(Q.where('list_id', listId)).fetch();
      for (const it of items) await it.markAsDeleted();
      const rec = await listCol().find(listId);
      await rec.markAsDeleted();
    });
    set((s) => ({ grocery: { ...s.grocery, viewingId: s.grocery.viewingId === listId ? null : s.grocery.viewingId } }));
    await get().refreshCore();
    runSync().then(() => get().refreshCore()).catch(() => {});
  },

  // -----------------------------------------------------------
  // IN-MEMORY MODULES — goals, businesses, budgets, subscriptions,
  // debts, household, checklists, apartment, settings. All blank
  // by default; the user populates every one of these themselves.
  // Not yet persisted offline (see README's "Sync scope").
  // -----------------------------------------------------------
  goals: [],
  businesses: [],
  activeBizId: null,
  budgets: [],
  subs: [],
  debts: [],
  household: [],
  checklists: [],
  apartment: { name: '', unit: '', rent: 0, deposit: 0, landlord: '', leaseStart: '', leaseEnd: '', utilities: '' },
  settings: {
    days: 2,
    notify: { bills: true, rent: true, subscriptions: true, debts: true, groceries: true, inventory: true, leases: true, goals: false, business: true },
  },

  addGoal: (g) => set((s) => ({ goals: [...s.goals, { id: uid('g'), current: 0, ...g }] })),

  /** rentalKind only matters when type === 'RENTAL': 'APARTMENT' (default) or 'SHORT_TERM'. */
  addBusiness: (name, type, rentalKind) => {
    const id = uid('biz');
    set((s) => ({ businesses: [...s.businesses, { id, name, type, rentalKind: rentalKind || null, products: [], sales: [], expenses: [], data: {} }], activeBizId: id }));
  },
  removeBusiness: (id) =>
    set((s) => {
      const rest = s.businesses.filter((b) => b.id !== id);
      return { businesses: rest, activeBizId: rest[0]?.id ?? null };
    }),
  renameBusiness: (id, name) => set((s) => ({ businesses: s.businesses.map((b) => (b.id === id ? { ...b, name } : b)) })),

  // generic collection helpers for personal modules
  addTo: (k, item) => set((s) => ({ [k]: [...s[k], { id: uid('x'), ...item }] })),
  patchIn: (k, id, p) => set((s) => ({ [k]: s[k].map((x) => (x.id === id ? { ...x, ...p } : x)) })),
  removeFrom: (k, id) => set((s) => ({ [k]: s[k].filter((x) => x.id !== id) })),

  // generic collection helpers for business-type workspaces
  addBizItem: (c, item) => get().patchBiz((b) => ({ ...b, data: { ...b.data, [c]: [...(b.data?.[c] || []), { id: uid('x'), ...item }] } })),
  patchBizItem: (c, id, p) => get().patchBiz((b) => ({ ...b, data: { ...b.data, [c]: (b.data?.[c] || []).map((x) => (x.id === id ? { ...x, ...p } : x)) } })),
  removeBizItem: (c, id) => get().patchBiz((b) => ({ ...b, data: { ...b.data, [c]: (b.data?.[c] || []).filter((x) => x.id !== id) } })),

  // checklists
  toggleCheck: (lid, iid) => set((s) => ({ checklists: s.checklists.map((l) => l.id === lid ? { ...l, items: l.items.map((i) => (i.id === iid ? { ...i, done: !i.done } : i)) } : l) })),
  addCheckItem: (lid, label) => set((s) => ({ checklists: s.checklists.map((l) => l.id === lid ? { ...l, items: [...l.items, { id: uid('ci'), label, done: false }] } : l) })),
  editCheckItem: (lid, iid, label) => set((s) => ({ checklists: s.checklists.map((l) => l.id === lid ? { ...l, items: l.items.map((i) => (i.id === iid ? { ...i, label } : i)) } : l) })),
  removeCheckItem: (lid, iid) => set((s) => ({ checklists: s.checklists.map((l) => l.id === lid ? { ...l, items: l.items.filter((i) => i.id !== iid) } : l) })),
  addChecklist: (name, template) => set((s) => ({ checklists: [...s.checklists, mkList(name, TEMPLATES[template] || [])] })),
  renameChecklist: (lid, name) => set((s) => ({ checklists: s.checklists.map((l) => (l.id === lid ? { ...l, name } : l)) })),

  setApartment: (a) => set({ apartment: a }),
  toggleNotify: (k) => set((s) => ({ settings: { ...s.settings, notify: { ...s.settings.notify, [k]: !s.settings.notify[k] } } })),
  setReminderDays: (days) => set((s) => ({ settings: { ...s.settings, days } })),

  /** Wipes every record — personal and business — back to a blank slate. Irreversible. */
  resetAllData: async (userId) => {
    await database.write(async () => { await database.unsafeResetDatabase(); });
    await get().refreshCore(); // leaves accounts/txns/bills empty, and lazily recreates an empty grocery list
    set({
      goals: [], businesses: [], activeBizId: null, budgets: [], subs: [], debts: [], household: [], checklists: [],
      apartment: { name: '', unit: '', rent: 0, deposit: 0, landlord: '', leaseStart: '', leaseEnd: '', utilities: '' },
    });
    if (userId) {
      try { await AsyncStorage.removeItem(extrasKey(userId)); } catch {}
      try { await deleteExtras(userId); } catch {}
    }
  },
  setActiveBiz: (id) => set({ activeBizId: id }),
  patchBiz: (fn) =>
    set((s) => ({ businesses: s.businesses.map((b) => (b.id === s.activeBizId ? fn(b) : b)) })),
  addProduct: (p) => get().patchBiz((b) => ({ ...b, products: [...b.products, { id: uid('p'), stock: 0, ...p }] })),
  updateProduct: (prod, p) => get().patchBiz((b) => ({ ...b, products: b.products.map((x) => (x.id === prod.id ? { ...x, ...p } : x)) })),
  removeProduct: (prod) => get().patchBiz((b) => ({ ...b, products: b.products.filter((x) => x.id !== prod.id) })),

  addSale: (productId, qty) =>
    get().patchBiz((b) => {
      const p = b.products.find((x) => x.id === productId);
      if (!p) return b;
      return {
        ...b,
        products: b.products.map((x) => (x.id === productId ? { ...x, stock: Math.max(0, x.stock - qty) } : x)),
        sales: [...b.sales, { id: uid('s'), product: p.name, qty, total: p.price * qty, date: today() }],
      };
    }),
  /** Adjusts stock by the qty delta and recomputes total at the product's current price. */
  updateSale: (sale, { qty }) =>
    get().patchBiz((b) => {
      const p = b.products.find((x) => x.name === sale.product);
      const delta = qty - sale.qty; // positive = selling more, so stock goes down further
      return {
        ...b,
        products: p ? b.products.map((x) => (x.id === p.id ? { ...x, stock: Math.max(0, x.stock - delta) } : x)) : b.products,
        sales: b.sales.map((x) => (x.id === sale.id ? { ...x, qty, total: p ? p.price * qty : x.total } : x)),
      };
    }),
  /** Deleting a sale restores the stock it had taken. */
  removeSale: (sale) =>
    get().patchBiz((b) => {
      const p = b.products.find((x) => x.name === sale.product);
      return {
        ...b,
        products: p ? b.products.map((x) => (x.id === p.id ? { ...x, stock: x.stock + sale.qty } : x)) : b.products,
        sales: b.sales.filter((x) => x.id !== sale.id),
      };
    }),

  addBizExpense: (e) => get().patchBiz((b) => ({ ...b, expenses: [...b.expenses, { id: uid('e'), date: today(), ...e }] })),
  updateBizExpense: (exp, e) => get().patchBiz((b) => ({ ...b, expenses: b.expenses.map((x) => (x.id === exp.id ? { ...x, ...e } : x)) })),
  removeBizExpense: (exp) => get().patchBiz((b) => ({ ...b, expenses: b.expenses.filter((x) => x.id !== exp.id) })),
}));

// ---------------------------------------------------------------
// Auto-save + cloud sync: whenever any of EXTRA_KEYS actually changes
// (reference comparison — every action above replaces arrays/objects
// rather than mutating them, so this is reliable), write the whole
// extras bundle to AsyncStorage AND push it to Supabase's
// `user_extras` table after a short debounce. Also pulls on reconnect
// / every couple of minutes, so a change made on another device shows
// up here without needing to sign out and back in. Started/stopped by
// App.js around the signed-in session's lifetime.
// ---------------------------------------------------------------
let saveTimer = null;
let watchedUserId = null;
let unsubscribeExtras = null;

function persistExtrasNow() {
  if (!watchedUserId) return;
  const state = useStore.getState();
  const payload = {};
  EXTRA_KEYS.forEach((k) => { payload[k] = state[k]; });
  const updatedAt = Date.now();

  AsyncStorage.setItem(extrasKey(watchedUserId), JSON.stringify({ payload, updatedAt })).catch((e) => {
    console.warn('[LifeLedger] Could not save data locally:', e?.message || e);
  });
  pushExtras(watchedUserId, payload, updatedAt).catch((e) => {
    // Offline, or the request failed — AsyncStorage already has it, and the
    // next successful save (or the periodic/reconnect pull-then-push below
    // isn't needed since THIS device's local copy is already newest) will
    // catch the cloud up. Nothing lost, just not synced yet.
    console.warn('[LifeLedger] Could not sync data to the cloud yet (will retry):', e?.message || e);
  });
}

export function watchExtras(userId) {
  stopWatchingExtras();
  watchedUserId = userId;
  unsubscribeExtras = useStore.subscribe((state, prev) => {
    if (EXTRA_KEYS.some((k) => state[k] !== prev[k])) {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(persistExtrasNow, 500);
    }
  });
  startExtrasSyncListeners(userId, (remote) => {
    applyExtras(useStore.setState, remote.payload);
    AsyncStorage.setItem(extrasKey(userId), JSON.stringify(remote)).catch(() => {});
  });
}

export function stopWatchingExtras() {
  if (unsubscribeExtras) { unsubscribeExtras(); unsubscribeExtras = null; }
  clearTimeout(saveTimer);
  saveTimer = null;
  watchedUserId = null;
  stopExtrasSyncListeners();
}
