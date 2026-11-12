import { SPACE } from './theme';
import React from 'react';
import { View } from 'react-native';
import { useStore } from './store';
import { C, peso, fmtDate, todayISO as T, cap } from './theme';
import { StatGrid, Stat, Pill, Btn } from './ui';
import { Section, opts, sum } from './generic';

const S = (label, value, color) => ({ label, value, color });
const net = (n) => (n >= 0 ? C.primary : C.danger);

const expenses = (title = 'Expenses') => ({
  key: 'expenses', title,
  fields: () => [{ key: 'desc', label: 'Description' }, { key: 'amount', label: 'Amount (₱)', numeric: true }],
  prepare: (v) => ({ ...v, date: T() }),
  row: (e) => ({ title: e.desc, meta: fmtDate(e.date || T()), amount: peso(e.amount) }),
});

const UNIT_STATUS = ['available', 'occupied', 'reserved', 'maintenance'];
const effInvoice = (i) => (i.status === 'sent' && i.due && i.due < T() ? 'overdue' : i.status);

/** Each config: stats(d) -> stat cards, sections -> list modules. d(collection) returns that business's records. */
export const WS = {
  FOOD: {
    stats: (d) => {
      const rev = sum(d('orders'), (o) => o.total), exp = sum(d('expenses'), (e) => e.amount);
      return [S('Food sales', peso(rev), C.primary), S('Food expenses', peso(exp), C.danger), S('Est. net', peso(rev - exp), net(rev - exp)), S('Orders', String(d('orders').length))];
    },
    sections: [
      {
        key: 'menu', title: 'Menu',
        fields: () => [
          { key: 'name', label: 'Menu item' }, { key: 'price', label: 'Selling price (₱)', numeric: true },
          { key: 'cost', label: 'Ingredient cost (₱)', numeric: true }, { key: 'qty', label: 'Available quantity', numeric: true, default: 0 },
        ],
        row: (m) => ({ title: m.name, meta: `Cost ${peso(m.cost)} · sells ${peso(m.price)} · profit ${peso(m.price - m.cost)}`, amount: `${m.qty} left` }),
      },
      {
        key: 'orders', title: 'Daily orders',
        fields: (d) => d('menu').length
          ? [{ key: 'item', label: 'Menu item', default: d('menu')[0].name, options: opts(d('menu'), (m) => m.name, (m) => m.name) }, { key: 'qty', label: 'Quantity', numeric: true, default: 1 }]
          : [{ key: 'item', label: 'Item' }, { key: 'qty', label: 'Quantity', numeric: true, default: 1 }, { key: 'total', label: 'Total (₱)', numeric: true }],
        prepare: (v, d) => { const m = d('menu').find((x) => x.name === v.item); return { ...v, total: v.total ?? (m ? m.price * v.qty : 0), date: T() }; },
        prepareUpdate: (v, d) => { const m = d('menu').find((x) => x.name === v.item); return { ...v, total: m ? m.price * v.qty : v.total }; },
        row: (o) => ({ title: `${o.item} × ${o.qty}`, meta: fmtDate(o.date), amount: peso(o.total) }),
      },
      {
        key: 'ingredients', title: 'Ingredients',
        fields: () => [{ key: 'name', label: 'Ingredient' }, { key: 'qty', label: 'In stock', numeric: true }, { key: 'min', label: 'Minimum stock', numeric: true, default: 1 }],
        row: (i) => ({ title: i.name, meta: `Minimum ${i.min}`, amount: String(i.qty), right: i.qty <= i.min ? <Pill tone="warn" text="Low stock" /> : null }),
      },
      expenses('Food expenses'),
    ],
  },

  RENTAL: {
    stats: (d) => {
      const u = d('units'), occ = u.filter((x) => x.status === 'occupied').length;
      const paid = sum(d('rent').filter((r) => r.status === 'paid'), (r) => r.amount);
      const pend = sum(d('rent').filter((r) => r.status !== 'paid'), (r) => r.amount);
      const exp = sum(d('expenses'), (e) => e.amount);
      return [S('Occupied', `${occ}/${u.length} units`), S('Rent collected', peso(paid), C.primary), S('Pending / overdue', peso(pend), pend ? C.danger : undefined), S('Net property income', peso(paid - exp), net(paid - exp))];
    },
    sections: [
      {
        key: 'units', title: 'Units',
        fields: () => [
          { key: 'unit', label: 'Unit number' }, { key: 'rent', label: 'Monthly rent (₱)', numeric: true },
          { key: 'status', label: 'Status', default: 'available', options: UNIT_STATUS.map((v) => ({ value: v, label: cap(v) })) },
          { key: 'tenant', label: 'Tenant (optional)', required: false },
        ],
        row: (u, { patch }) => ({
          title: `Unit ${u.unit}`, meta: `${u.tenant || 'No tenant'} · ${peso(u.rent)}/mo · tap to change status`,
          right: <Pill tone={u.status === 'occupied' ? 'ok' : u.status === 'available' ? 'warn' : 'bad'} text={cap(u.status)} />,
          onPress: () => patch({ status: UNIT_STATUS[(UNIT_STATUS.indexOf(u.status) + 1) % 4] }),
        }),
      },
      {
        key: 'tenants', title: 'Tenants',
        fields: () => [
          { key: 'name', label: 'Tenant name' }, { key: 'contact', label: 'Contact', required: false }, { key: 'unit', label: 'Unit' },
          { key: 'deposit', label: 'Deposit (₱)', numeric: true, default: 0 }, { key: 'leaseEnd', label: 'Lease end (YYYY-MM-DD)', required: false },
        ],
        row: (t) => ({ title: t.name, meta: `Unit ${t.unit} · ${t.contact || 'no contact'}${t.leaseEnd ? ' · lease to ' + fmtDate(t.leaseEnd) : ''}`, amount: t.deposit ? `${peso(t.deposit)} dep.` : undefined }),
      },
      {
        key: 'rent', title: 'Rent collection',
        fields: () => [{ key: 'tenant', label: 'Tenant' }, { key: 'unit', label: 'Unit' }, { key: 'amount', label: 'Amount (₱)', numeric: true }, { key: 'due', label: 'Due date (YYYY-MM-DD)', default: T() }],
        prepare: (v) => ({ ...v, status: 'pending' }),
        row: (r, { patch }) => {
          const late = r.status !== 'paid' && r.due < T();
          return {
            title: `${r.tenant} · Unit ${r.unit}`, meta: `Due ${fmtDate(r.due)}${late ? ' · overdue' : ''}`, amount: peso(r.amount),
            tone: late ? 'overdue' : r.status === 'paid' ? 'paid' : null,
            right: r.status === 'paid' ? <Pill text="Paid" /> : <Btn small ghost label="Mark paid" onPress={() => patch({ status: 'paid' })} />,
          };
        },
      },
      expenses('Property expenses'),
    ],
  },

  SERVICE: {
    stats: (d) => {
      const rev = sum(d('bookings').filter((b) => b.status === 'completed' && b.paid), (b) => b.fee), exp = sum(d('expenses'), (e) => e.amount);
      return [S('Revenue', peso(rev), C.primary), S('Expenses', peso(exp), C.danger), S('Net profit', peso(rev - exp), net(rev - exp)), S('Upcoming', `${d('bookings').filter((b) => b.status === 'scheduled').length} bookings`)];
    },
    sections: [
      {
        key: 'services', title: 'Services',
        fields: () => [{ key: 'name', label: 'Service' }, { key: 'fee', label: 'Fee (₱)', numeric: true }],
        row: (s) => ({ title: s.name, amount: `${peso(s.fee)}/service` }),
      },
      {
        key: 'bookings', title: 'Bookings',
        fields: (d) => [
          { key: 'customer', label: 'Customer' },
          d('services').length
            ? { key: 'service', label: 'Service', default: d('services')[0].name, options: opts(d('services'), (s) => s.name, (s) => s.name) }
            : { key: 'service', label: 'Service' },
          { key: 'date', label: 'Date (YYYY-MM-DD)', default: T() },
        ],
        prepare: (v, d) => ({ ...v, fee: d('services').find((s) => s.name === v.service)?.fee ?? 0, status: 'scheduled', paid: false }),
        row: (b, { patch }) => ({
          title: `${b.customer} · ${b.service}`, meta: `${fmtDate(b.date)} · ${cap(b.status)}${b.paid ? ' · paid' : ''}`, amount: peso(b.fee),
          tone: b.status === 'completed' ? 'paid' : null,
          right: b.status === 'scheduled' ? <Btn small ghost label="Done & paid" onPress={() => patch({ status: 'completed', paid: true })} /> : null,
        }),
      },
      expenses(),
    ],
  },

  FREELANCE: {
    stats: (d) => {
      const paid = sum(d('invoices').filter((i) => i.status === 'paid'), (i) => i.amount);
      const out = sum(d('invoices').filter((i) => i.status !== 'paid' && i.status !== 'draft'), (i) => i.amount);
      const exp = sum(d('expenses'), (e) => e.amount);
      return [S('Paid income', peso(paid), C.primary), S('Outstanding', peso(out), out ? C.gold : undefined), S('Expenses', peso(exp), C.danger), S('Net profit', peso(paid - exp), net(paid - exp))];
    },
    sections: [
      {
        key: 'clients', title: 'Clients',
        fields: () => [{ key: 'name', label: 'Client' }, { key: 'contact', label: 'Contact', required: false }],
        row: (c) => ({ title: c.name, meta: c.contact || 'No contact' }),
      },
      {
        key: 'invoices', title: 'Invoices',
        fields: (d) => [
          d('clients').length
            ? { key: 'client', label: 'Client', default: d('clients')[0].name, options: opts(d('clients'), (c) => c.name, (c) => c.name) }
            : { key: 'client', label: 'Client' },
          { key: 'amount', label: 'Amount (₱)', numeric: true }, { key: 'due', label: 'Due date (YYYY-MM-DD)', default: T() },
        ],
        prepare: (v) => ({ ...v, status: 'draft' }),
        row: (i, { patch }) => {
          const st = effInvoice(i);
          return {
            title: i.client, meta: `Due ${i.due ? fmtDate(i.due) : '—'}`, amount: peso(i.amount),
            tone: st === 'overdue' ? 'overdue' : st === 'paid' ? 'paid' : null,
            right: st === 'paid' ? <Pill text="Paid" />
              : <View style={{ flexDirection: 'row', gap: SPACE.xs, alignItems: 'center' }}>
                  <Pill tone={st === 'overdue' ? 'bad' : 'warn'} text={cap(st)} />
                  <Btn small ghost label={st === 'draft' ? 'Send' : 'Mark paid'} onPress={() => patch({ status: st === 'draft' ? 'sent' : 'paid' })} />
                </View>,
          };
        },
      },
      expenses(),
    ],
  },

  OTHER: {
    stats: (d) => {
      const inc = sum(d('entries').filter((e) => e.kind === 'income'), (e) => e.amount), exp = sum(d('entries').filter((e) => e.kind === 'expense'), (e) => e.amount);
      return [S('Income', peso(inc), C.primary), S('Expenses', peso(exp), C.danger), S('Net profit', peso(inc - exp), net(inc - exp)), S('Records', String(d('entries').length))];
    },
    sections: [{
      key: 'entries', title: 'Income & expenses',
      fields: () => [
        { key: 'kind', label: 'Type', default: 'income', options: [{ value: 'income', label: 'Income' }, { value: 'expense', label: 'Expense' }] },
        { key: 'desc', label: 'Description' }, { key: 'amount', label: 'Amount (₱)', numeric: true },
      ],
      prepare: (v) => ({ ...v, date: T() }),
      row: (e) => ({ title: e.desc, meta: fmtDate(e.date || T()), amount: `${e.kind === 'income' ? '+' : '-'}${peso(e.amount)}` }),
    }],
  },
};

/** Renders the stats + modules for whichever non-Selling business type is active. */
export function Workspace({ biz }) {
  const { addBizItem, patchBizItem, removeBizItem } = useStore();
  const cfg = WS[biz.type];
  const d = (c) => biz.data?.[c] || [];
  return (
    <View>
      <View style={{ height: 14 }} />
      <StatGrid>{cfg.stats(d).map((x) => <Stat key={x.label} {...x} />)}</StatGrid>
      {cfg.sections.map((sec) => (
        <Section
          key={sec.key} title={sec.title} items={d(sec.key)} fields={sec.fields(d)}
          onAdd={(v) => addBizItem(sec.key, sec.prepare ? sec.prepare(v, d) : v)}
          onUpdate={(it, v) => patchBizItem(sec.key, it.id, sec.prepareUpdate ? sec.prepareUpdate(v, d) : v)}
          onDelete={(it) => removeBizItem(sec.key, it.id)}
          rowProps={(it) => sec.row(it, { patch: (p) => patchBizItem(sec.key, it.id, p) })}
        />
      ))}
    </View>
  );
}

/** Revenue / expenses for any business, used by the Assistant. */
export function bizSummary(b) {
  const d = (c) => b.data?.[c] || [];
  if (b.type === 'SELLING') {
    const rev = sum(b.sales, (x) => x.total);
    const cogs = sum(b.sales, (x) => (b.products.find((p) => p.name === x.product)?.cost || 0) * x.qty);
    return { revenue: rev, expenses: sum(b.expenses, (e) => e.amount) + cogs };
  }
  const exp = sum(d('expenses'), (e) => e.amount);
  if (b.type === 'FOOD') return { revenue: sum(d('orders'), (o) => o.total), expenses: exp };
  if (b.type === 'RENTAL') {
    if (b.rentalKind === 'SHORT_TERM') return { revenue: sum(d('bookings').filter((x) => x.paymentPaid), (x) => x.rate), expenses: exp };
    return { revenue: sum(d('rent').filter((r) => r.status === 'paid'), (r) => r.amount), expenses: exp };
  }
  if (b.type === 'SERVICE') return { revenue: sum(d('bookings').filter((x) => x.status === 'completed' && x.paid), (x) => x.fee), expenses: exp };
  if (b.type === 'FREELANCE') return { revenue: sum(d('invoices').filter((i) => i.status === 'paid'), (i) => i.amount), expenses: exp };
  return { revenue: sum(d('entries').filter((e) => e.kind === 'income'), (e) => e.amount), expenses: sum(d('entries').filter((e) => e.kind === 'expense'), (e) => e.amount) };
}
