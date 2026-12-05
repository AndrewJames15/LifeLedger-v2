import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import { AppearancePicker } from './AccountSecurityScreen';
import { SignOutControl } from '../components/SignOutControl';
import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, Share, Alert, StyleSheet } from 'react-native';
import { useStore } from '../store';
import { useAuth } from '../auth';
import { useOnboarding } from '../onboarding';
import { bizSummary } from '../workspaces';
import { C, R, peso, fmtDate, todayISO, addDays } from '../theme';
import { Screen, SectionTitle, Row, Stat, StatGrid, Pill, Progress, Btn, BtnRow, Empty, FormSheet, Group, GroupRow, GroupSwitch } from '../ui';
import { Section, sum } from '../generic';
import { ResidentSelect } from '../v2/components/ResidentFormControls';

/* ---------------- MORE HUB ---------------- */
const TILES = [
  ['Insights', '📈', 'Cash flow, spending & suggestions'],
  ['Budget', '📊', 'Category limits vs. spend'], ['Subscriptions', '🔁', 'Renewals & monthly cost'],
  ['Debts', '💳', 'Loans & installments'], ['Household', '🧴', 'Supplies & low stock'],
  ['Checklists', '✅', 'Adulting checklists'], ['Apartment', '🏢', 'Lease & move-in'],
  ['Planner', '📅', 'Everything on a calendar'], ['Assistant', '🤖', 'Ask about your data'],
  ['Afford', '🧮', 'Can I afford this?'], ['LifeCost', '🏷️', 'Monthly cost of living'],
  ['Savings', '🎯', 'Goals & progress'], ['Help', '❓', 'How to use every feature'],
  ['Profile', '👤', 'Account details, preferences, and log out'],
  ['Settings', '⚙️', 'Reminders, export, data'],
];
export function MoreScreen({ navigation }) {
  return (
    <Screen title="More" subtitle="Everything else in your life, one tap away.">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm }}>
        {TILES.map(([name, icon, desc]) => (
          <Pressable key={name} onPress={() => navigation.navigate(name)} style={m.tile}>
            <Text style={{ fontSize: TYPE.xl, marginBottom: SPACE.xs }}>{icon}</Text>
            <Text style={m.tileTitle}>{name === 'Afford' ? 'Can I afford this?' : name === 'LifeCost' ? 'Life cost' : name === 'Debts' ? 'Debt & Loans' : name === 'Help' ? 'Help & Tutorial' : name}</Text>
            <Text style={m.tileDesc}>{desc}</Text>
          </Pressable>
        ))}
      </View>
    </Screen>
  );
}

/* ---------------- BUDGET ---------------- */
export function BudgetScreen() {
  const { budgets, txns, addTo, patchIn, removeFrom } = useStore();
  const month = todayISO().slice(0, 7);
  const spentOf = (c) => sum(txns.filter((t) => t.type === 'expense' && t.date.startsWith(month) && (t.cat || '').toLowerCase() === c.toLowerCase()), (t) => t.amount);
  const totalLimit = sum(budgets, (b) => b.limit), totalSpent = sum(budgets, (b) => spentOf(b.category));
  return (
    <Screen title="Budget" subtitle="Monthly limits per category. Spending is matched by transaction category.">
      <StatGrid>
        <Stat label="Total budget" value={peso(totalLimit)} />
        <Stat label="Spent" value={peso(totalSpent)} color={C.danger} />
        <Stat label="Remaining" value={peso(totalLimit - totalSpent)} color={C.primary} />
      </StatGrid>
      <Section
        title="Categories" items={budgets} empty="No budgets yet — add a category limit."
        fields={[{ key: 'category', label: 'Category (matches transaction category)', placeholder: 'e.g. Food' }, { key: 'limit', label: 'Monthly limit (₱)', numeric: true }]}
        onAdd={(v) => addTo('budgets', v)} onUpdate={(b, v) => patchIn('budgets', b.id, v)} onDelete={(b) => removeFrom('budgets', b.id)}
        rowProps={(b) => {
          const spent = spentOf(b.category), pct = Math.round((spent / b.limit) * 100);
          return {
            title: b.category,
            meta: pct >= 80 ? `You have used ${pct}% of your ${b.category} budget.` : `${peso(spent)} of ${peso(b.limit)} · ${pct}% used`,
            amount: `${peso(b.limit - spent)} left`, progress: pct,
            progressColor: pct >= 100 ? C.danger : pct >= 80 ? C.gold : C.primary, tone: pct >= 100 ? 'overdue' : null,
          };
        }}
      />
    </Screen>
  );
}

/* ---------------- SUBSCRIPTIONS ---------------- */
export function SubscriptionsScreen() {
  const { subs, addTo, patchIn, removeFrom } = useStore();
  const monthly = sum(subs, (x) => (x.cycle === 'Yearly' ? x.amount / 12 : x.amount));
  return (
    <Screen title="Subscriptions" subtitle="Every recurring service in one place. Long-press to delete.">
      <StatGrid>
        <Stat label="Monthly cost" value={peso(monthly)} />
        <Stat label="Annual cost" value={peso(monthly * 12)} />
      </StatGrid>
      <Section
        title="Active subscriptions" items={[...subs].sort((a, b) => a.renew.localeCompare(b.renew))}
        fields={[
          { key: 'name', label: 'Service', placeholder: 'e.g. Spotify' }, { key: 'amount', label: 'Amount (₱)', numeric: true },
          { key: 'renew', label: 'Next renewal (YYYY-MM-DD)', default: addDays(30) },
          { key: 'cycle', label: 'Billing', default: 'Monthly', options: [{ value: 'Monthly', label: 'Monthly' }, { value: 'Yearly', label: 'Yearly' }] },
        ]}
        onAdd={(v) => addTo('subs', v)} onUpdate={(x, v) => patchIn('subs', x.id, v)} onDelete={(x) => removeFrom('subs', x.id)}
        rowProps={(x) => ({ title: x.name, meta: `${x.cycle} · renews ${fmtDate(x.renew)}`, amount: peso(x.amount) })}
      />
    </Screen>
  );
}

/* ---------------- DEBTS ---------------- */
export function DebtsScreen() {
  const { debts, accounts, paymentHistory, addTo, patchIn, removeFrom, payDebt } = useStore();
  const [paying, setPaying] = useState(null);
  const debtHistory = paymentHistory.filter((h) => h.kind === 'debt');
  return (
    <Screen title="Debt & Loans" subtitle="Balances and payments you've recorded. Long-press to delete.">
      <StatGrid>
        <Stat label="Total remaining" value={peso(sum(debts, (d) => d.remaining))} color={C.danger} />
        <Stat label="Monthly payments" value={peso(sum(debts.filter((d) => d.remaining > 0), (d) => d.monthly))} />
      </StatGrid>
      <Section
        title="Debts" items={debts} empty="No debts recorded."
        fields={[
          { key: 'name', label: 'Name', placeholder: 'e.g. Credit card' }, { key: 'total', label: 'Original amount (₱)', numeric: true },
          { key: 'remaining', label: 'Remaining balance (₱)', numeric: true }, { key: 'monthly', label: 'Monthly payment (₱)', numeric: true },
          { key: 'due', label: 'Next due (YYYY-MM-DD)', default: addDays(14) },
        ]}
        onAdd={(v) => addTo('debts', { ...v, payments: 0 })} onUpdate={(d, v) => patchIn('debts', d.id, v)} onDelete={(d) => removeFrom('debts', d.id)}
        rowProps={(d) => ({
          title: d.name,
          meta: `${peso(d.monthly)}/mo · ${d.remaining > 0 ? Math.ceil(d.remaining / (d.monthly || 1)) + ' payments left' : 'paid off'} · ${d.payments || 0} paid`,
          amount: peso(d.remaining), progress: ((d.total - d.remaining) / d.total) * 100,
          right: d.remaining > 0
            ? <Btn small label="Log payment" onPress={() => setPaying(d)} />
            : <Pill text="Paid off" />,
        })}
      />

      <SectionTitle>Payment history</SectionTitle>
      {debtHistory.length ? debtHistory.slice(0, 20).map((h) => (
        <Row key={h.id} title={h.sourceName} meta={fmtDate(h.date)} amount={peso(h.amount)} />
      )) : <Empty text="No debt payments logged yet." />}

      <FormSheet
        visible={!!paying} title={paying ? `Log payment — ${paying.name}` : ''} submitLabel="Confirm payment"
        onClose={() => setPaying(null)}
        onSubmit={(v) => { payDebt(paying, v); setPaying(null); }}
        fields={paying ? [
          { key: 'amount', label: 'Amount (₱)', numeric: true, default: paying.monthly },
          { key: 'date', label: 'Date paid (YYYY-MM-DD)', default: todayISO() },
          ...(accounts.length > 1 ? [{ key: 'accountId', label: 'Pay from', default: accounts[0]?.id, options: accounts.map((a) => ({ value: a.id, label: a.name })) }] : []),
        ] : []}
      />
    </Screen>
  );
}

/* ---------------- HOUSEHOLD ---------------- */
export function HouseholdScreen() {
  const { household, addTo, patchIn, removeFrom } = useStore();
  const low = household.filter((h) => h.qty <= h.min).length;
  return (
    <Screen title="Household" subtitle="Supplies that quietly run out. Use − and + as you go.">
      <StatGrid><Stat label="Items tracked" value={String(household.length)} /><Stat label="Low stock" value={String(low)} color={low ? C.danger : undefined} /></StatGrid>
      <Section
        title="Supplies" items={household} empty="No supplies tracked yet."
        fields={[{ key: 'name', label: 'Item', placeholder: 'e.g. Cooking oil' }, { key: 'qty', label: 'Quantity', numeric: true }, { key: 'min', label: 'Minimum stock', numeric: true, default: 1 }]}
        onAdd={(v) => addTo('household', v)} onUpdate={(h, v) => patchIn('household', h.id, v)} onDelete={(h) => removeFrom('household', h.id)}
        rowProps={(h) => ({
          title: h.name, meta: `Minimum ${h.min}`,
          right: (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.xs }}>
              {h.qty <= h.min ? <Pill tone="warn" text="Low" /> : null}
              <Btn small ghost label="−" onPress={() => patchIn('household', h.id, { qty: Math.max(0, h.qty - 1) })} />
              <Text style={{ fontWeight: '700', minWidth: 22, textAlign: 'center', color: C.ink }}>{h.qty}</Text>
              <Btn small ghost label="+" onPress={() => patchIn('household', h.id, { qty: h.qty + 1 })} />
            </View>
          ),
        })}
      />
    </Screen>
  );
}

/* ---------------- CHECKLISTS ---------------- */
export function ChecklistsScreen() {
  const { checklists, toggleCheck, addCheckItem, editCheckItem, removeCheckItem, addChecklist, renameChecklist, removeFrom } = useStore();
  const [sheet, setSheet] = useState(null); // 'list' | listId (add item) | { listId, item } (edit item) | { renameId }
  const [renameVal, setRenameVal] = useState('');

  const titlePress = (l) => Alert.alert(l.name, undefined, [
    { text: 'Rename', onPress: () => { setRenameVal(l.name); setSheet({ renameId: l.id }); } },
    { text: 'Delete checklist', style: 'destructive', onPress: () => Alert.alert('Delete checklist?', l.name, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removeFrom('checklists', l.id) }]) },
    { text: 'Cancel', style: 'cancel' },
  ]);
  const itemPress = (l, i) => Alert.alert(i.label, undefined, [
    { text: 'Edit', onPress: () => setSheet({ listId: l.id, item: i }) },
    { text: 'Delete', style: 'destructive', onPress: () => removeCheckItem(l.id, i.id) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  return (
    <Screen title="Adulting checklists" subtitle="Reusable life checklists. Tap a title or item to rename, edit or delete.">
      <BtnRow><Btn small label="+ Checklist" onPress={() => setSheet('list')} /></BtnRow>
      {checklists.map((l) => {
        const done = l.items.filter((i) => i.done).length;
        return (
          <View key={l.id} style={m.card}>
            <Pressable onPress={() => titlePress(l)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={m.cardTitle}>{l.name}</Text><Text style={{ fontSize: TYPE.xs, color: C.muted }}>{done}/{l.items.length}</Text>
            </Pressable>
            <Progress pct={l.items.length ? (done / l.items.length) * 100 : 0} />
            <View style={{ height: 8 }} />
            {l.items.map((i) => (
              <Pressable key={i.id} onPress={() => toggleCheck(l.id, i.id)} onLongPress={() => itemPress(l, i)} style={m.item}>
                <View style={[m.check, i.done && { backgroundColor: C.primary, borderColor: C.primary }]}>{i.done ? <Text style={{ color: C.onPrimary, fontSize: TYPE.xs }}>✓</Text> : null}</View>
                <Text style={[{ fontSize: TYPE.sm, color: C.ink, flex: 1 }, i.done && { textDecorationLine: 'line-through', opacity: 0.5 }]}>{i.label}</Text>
              </Pressable>
            ))}
            <View style={{ marginTop: SPACE.xs, alignItems: 'flex-start' }}><Btn small ghost label="+ item" onPress={() => setSheet(l.id)} /></View>
          </View>
        );
      })}
      {!checklists.length && <Empty text="No checklists yet." />}

      <FormSheet visible={sheet === 'list'} title="New checklist" onClose={() => setSheet(null)} onSubmit={(v) => addChecklist(v.name, v.template)}
        fields={[{ key: 'name', label: 'Name' }, { key: 'template', label: 'Start from', default: 'Blank', options: ['Blank', 'Moving out', 'First job', 'Starting a business', 'Move-in'].map((t) => ({ value: t, label: t })) }]} />
      <FormSheet visible={typeof sheet === 'string' && sheet !== 'list'} title="Add item" onClose={() => setSheet(null)} onSubmit={(v) => addCheckItem(sheet, v.label)} fields={[{ key: 'label', label: 'Task' }]} />
      <FormSheet visible={!!sheet?.renameId} title="Rename checklist" submitLabel="Save" onClose={() => setSheet(null)}
        onSubmit={(v) => renameChecklist(sheet.renameId, v.name)} fields={[{ key: 'name', label: 'Name', default: renameVal }]} />
      <FormSheet visible={!!sheet?.item} title="Edit item" submitLabel="Save changes" onClose={() => setSheet(null)}
        onSubmit={(v) => editCheckItem(sheet.listId, sheet.item.id, v.label)}
        fields={sheet?.item ? [{ key: 'label', label: 'Task', default: sheet.item.label }] : []} />
    </Screen>
  );
}

/* ---------------- APARTMENT ---------------- */
export function ApartmentScreen({ navigation }) {
  const { apartment: a, setApartment } = useStore();
  const [open, setOpen] = useState(false);
  const left = a.leaseEnd ? Math.ceil((new Date(a.leaseEnd) - new Date()) / 864e5) : null;
  const lines = [['Apartment', a.name], ['Unit', a.unit], ['Monthly rent', a.rent ? peso(a.rent) : ''], ['Security deposit', a.deposit ? peso(a.deposit) : ''], ['Landlord', a.landlord],
    ['Lease start', a.leaseStart && fmtDate(a.leaseStart)], ['Lease end', a.leaseEnd && `${fmtDate(a.leaseEnd)}${left != null ? ` · ${left} days left` : ''}`], ['Utilities', a.utilities]];
  const F = (key, label, extra) => ({ key, label, default: a[key] ?? '', required: false, ...extra });
  return (
    <Screen title="Apartment" subtitle="Lease details and move-in info.">
      <BtnRow><Btn small label="Edit details" onPress={() => setOpen(true)} /><Btn small ghost label="Move-in checklist" onPress={() => navigation.navigate('Checklists')} /></BtnRow>
      <View style={{ height: 10 }} />
      {lines.map(([k, v]) => <Row key={k} title={k} meta={v || 'Not set'} />)}
      <FormSheet visible={open} title="Apartment details" onClose={() => setOpen(false)} onSubmit={setApartment}
        fields={[F('name', 'Apartment name'), F('unit', 'Unit number'), F('rent', 'Monthly rent (₱)', { numeric: true }), F('deposit', 'Security deposit (₱)', { numeric: true }),
          F('landlord', 'Landlord'), F('leaseStart', 'Lease start (YYYY-MM-DD)'), F('leaseEnd', 'Lease end (YYYY-MM-DD)'), F('utilities', 'Utility responsibilities')]} />
    </Screen>
  );
}

/* ---------------- PLANNER ---------------- */
function buildEvents(s) {
  const ev = [];
  s.bills.filter((b) => b.status !== 'paid').forEach((b) => ev.push({ date: b.due, title: b.name, kind: 'Bill', amount: b.amount }));
  s.subs.forEach((x) => ev.push({ date: x.renew, title: x.name, kind: 'Subscription', amount: x.amount }));
  s.debts.filter((d) => d.remaining > 0 && d.due).forEach((d) => ev.push({ date: d.due, title: d.name, kind: 'Debt', amount: d.monthly }));
  if (s.apartment.leaseEnd) ev.push({ date: s.apartment.leaseEnd, title: 'Lease ends', kind: 'Lease' });
  s.businesses.forEach((b) => {
    (b.data?.rent || []).filter((r) => r.status !== 'paid').forEach((r) => ev.push({ date: r.due, title: `${r.tenant} rent`, kind: 'Tenant rent', amount: r.amount }));
    (b.data?.invoices || []).filter((i) => i.status !== 'paid' && i.due).forEach((i) => ev.push({ date: i.due, title: `${i.client} invoice`, kind: 'Invoice', amount: i.amount }));
    (b.data?.bookings || []).filter((x) => x.status === 'scheduled').forEach((x) => ev.push({ date: x.date, title: `${x.customer} · ${x.service}`, kind: 'Booking', amount: x.fee }));
  });
  return ev.filter((e) => e.date).sort((a, b) => a.date.localeCompare(b.date));
}
export function PlannerScreen() {
  const s = useStore();
  const events = buildEvents(s);
  const [sel, setSel] = useState(todayISO());
  const now = new Date(), y = now.getFullYear(), mo = now.getMonth();
  const first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
  const iso = (d) => `${y}-${String(mo + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const onDay = events.filter((e) => e.date === sel);
  const upcoming = events.filter((e) => e.date >= todayISO()).slice(0, 8);
  const evRow = (e, i) => ({ title: e.title, meta: `${e.kind} · ${fmtDate(e.date)}`, amount: e.amount ? peso(e.amount) : undefined, tone: e.date < todayISO() ? 'overdue' : null });
  return (
    <Screen title="Planner" subtitle={now.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}>
      <View style={m.cal}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={m.calHead}>{d}</Text>)}
        {cells.map((d, i) => (
          <Pressable key={i} disabled={!d} onPress={() => setSel(iso(d))} style={[m.cell, d && iso(d) === sel && { backgroundColor: C.primary }]}>
            {d ? <Text style={[m.cellText, iso(d) === sel && { color: C.onPrimary }, iso(d) === todayISO() && { fontWeight: '800' }]}>{d}</Text> : null}
            {d && events.some((e) => e.date === iso(d)) ? <View style={[m.dot, iso(d) === sel && { backgroundColor: C.onPrimary }]} /> : null}
          </Pressable>
        ))}
      </View>
      <SectionTitle>{fmtDate(sel)}</SectionTitle>
      {onDay.length ? onDay.map((e, i) => <Row key={i} {...evRow(e, i)} />) : <Empty text="Nothing scheduled this day." />}
      <SectionTitle>Upcoming</SectionTitle>
      {upcoming.length ? upcoming.map((e, i) => <Row key={i} {...evRow(e, i)} />) : <Empty text="Nothing coming up." />}
    </Screen>
  );
}

/* ---------------- ASSISTANT (summarizes your stored data) ---------------- */
function answer(qRaw) {
  const s = useStore.getState(), q = qRaw.toLowerCase(), wk = addDays(7), has = (...w) => w.some((x) => q.includes(x));
  const month = todayISO().slice(0, 7);
  if (has('grocer')) {
    const g = s.grocery.active;
    if (!g) return 'No grocery trip set up yet — add items from the Grocery tab.';
    const pastTrips = s.grocery.lists.filter((l) => l.status !== 'active').length;
    return `Current grocery trip: ${peso(g.spent)} in the cart of ${peso(g.budget)} budget (${peso(g.budget - g.spent)} left). Recorded grocery-category spending this month: ${peso(sum(s.txns.filter((t) => t.type === 'expense' && t.date.startsWith(month) && /food|grocer/i.test(t.cat || '')), (t) => t.amount))}.${pastTrips ? ` You also have ${pastTrips} past trip${pastTrips > 1 ? 's' : ''} in your grocery history.` : ''}`;
  }
  if (has('bill', 'due')) {
    const l = s.bills.filter((b) => b.status !== 'paid' && b.due <= wk).sort((a, b) => a.due.localeCompare(b.due));
    return l.length ? `Due within 7 days: ${l.map((b) => `${b.name} ${peso(b.amount)} (${fmtDate(b.due)}${b.status === 'overdue' ? ', overdue' : ''})`).join('; ')}. Total ${peso(sum(l, (b) => b.amount))}.` : 'No unpaid bills are due in the next 7 days.';
  }
  if (has('subscri')) return s.subs.length ? `You have ${s.subs.length} subscriptions: ${s.subs.map((x) => `${x.name} ${peso(x.amount)}/${x.cycle === 'Yearly' ? 'yr' : 'mo'}`).join(', ')}. About ${peso(sum(s.subs, (x) => (x.cycle === 'Yearly' ? x.amount / 12 : x.amount)))} per month.` : 'No subscriptions recorded.';
  if (has('rent') && s.businesses.some((b) => b.type === 'RENTAL')) {
    return s.businesses.filter((b) => b.type === 'RENTAL').map((b) => { const r = b.data?.rent || []; return `${b.name}: ${peso(sum(r.filter((x) => x.status === 'paid'), (x) => x.amount))} collected, ${peso(sum(r.filter((x) => x.status !== 'paid'), (x) => x.amount))} still pending.`; }).join(' ');
  }
  if (has('business', 'profit', 'made', 'revenue', 'sales', 'earn')) {
    return s.businesses.length ? s.businesses.map((b) => { const f = bizSummary(b); return `${b.name}: revenue ${peso(f.revenue)}, expenses ${peso(f.expenses)}, net ${peso(f.revenue - f.expenses)}.`; }).join(' ') : 'You have no businesses yet.';
  }
  if (has('saving', 'goal')) return s.goals.length ? s.goals.map((g) => `${g.name}: ${peso(g.current)} of ${peso(g.target)} (${Math.round((g.current / g.target) * 100)}%)`).join('; ') + '.' : 'No savings goals yet.';
  if (has('budget', 'left', 'remaining')) {
    const spent = (c) => sum(s.txns.filter((t) => t.type === 'expense' && t.date.startsWith(month) && (t.cat || '').toLowerCase() === c.toLowerCase()), (t) => t.amount);
    return s.budgets.length ? s.budgets.map((b) => `${b.category}: ${peso(b.limit - spent(b.category))} left of ${peso(b.limit)}`).join('; ') + '.' : 'No budgets set yet.';
  }
  if (has('spend', 'spent', 'expense')) return `Recorded expenses so far: ${peso(sum(s.txns.filter((t) => t.type === 'expense'), (t) => t.amount))}.`;
  return 'I can summarize what you’ve recorded: bills due, groceries, subscriptions, rent collected, business profit, savings goals, or budgets. I don’t give financial, legal, tax or investment advice.';
}
export function AssistantScreen() {
  const [msgs, setMsgs] = useState([{ me: false, text: 'Hi! Ask me about your bills, groceries, subscriptions, budgets, goals or businesses.' }]);
  const [q, setQ] = useState('');
  const ask = (text) => { const t = text.trim(); if (!t) return; setMsgs((x) => [{ me: false, text: answer(t) }, { me: true, text: t }, ...x]); setQ(''); };
  const chips = ['What bills are due this week?', 'How much did my business make?', 'What subscriptions do I have?', 'Show me my savings goals'];
  return (
    <Screen title="Life Assistant" subtitle="Summarizes your own data — not financial advice.">
      <BtnRow>{chips.map((c) => <Btn key={c} small ghost label={c} onPress={() => ask(c)} />)}</BtnRow>
      <View style={{ flexDirection: 'row', gap: SPACE.sm, marginVertical: SPACE.sm }}>
        <TextInput style={[m.input, { flex: 1 }]} value={q} onChangeText={setQ} placeholder="Ask about your money…" placeholderTextColor={C.muted} onSubmitEditing={() => ask(q)} returnKeyType="send" />
        <Btn label="Ask" onPress={() => ask(q)} />
      </View>
      {msgs.map((x, i) => (
        <View key={msgs.length - i} style={[m.bubble, x.me ? m.me : m.bot]}><Text style={{ color: x.me ? '#fff' : C.ink, fontSize: TYPE.sm, lineHeight: 20 }}>{x.text}</Text></View>
      ))}
    </Screen>
  );
}

/* ---------------- CAN I AFFORD THIS? ---------------- */
export function AffordScreen() {
  const { accounts, bills, subs, grocery } = useStore();
  const groceryBudget = grocery.active?.budget || 0;
  const [item, setItem] = useState(''), [price, setPrice] = useState('');
  const avail = sum(accounts, (a) => a.balance), obligations = sum(bills.filter((b) => b.status !== 'paid'), (b) => b.amount);
  const p = Number(price) || 0, after = avail - p, afterObl = after - obligations;
  return (
    <Screen title="Can I afford this?" subtitle="Shows the numbers. The decision is yours.">
      <TextInput style={m.input} value={item} onChangeText={setItem} placeholder="Item (e.g. New phone)" placeholderTextColor={C.muted} />
      <View style={{ height: 8 }} />
      <TextInput style={m.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="Price (₱)" placeholderTextColor={C.muted} />
      {p > 0 && (
        <View style={{ marginTop: SPACE.lg }}>
          <Row title="Current available money" amount={peso(avail)} />
          <Row title="Upcoming unpaid bills" amount={`-${peso(obligations)}`} />
          <Row title={`${item || 'Purchase'} price`} amount={`-${peso(p)}`} />
          <Row title="Available after purchase" amount={peso(after)} tone={after < 0 ? 'overdue' : null} />
          <Row title="After purchase and unpaid bills" amount={peso(afterObl)} tone={afterObl < 0 ? 'overdue' : null} style={{ borderWidth: 2 }} />
          <Text style={m.note}>Also upcoming: subscriptions {peso(sum(subs, (x) => (x.cycle === 'Yearly' ? 0 : x.amount)))}/mo and a grocery budget of {peso(groceryBudget)}.</Text>
        </View>
      )}
    </Screen>
  );
}

/* ---------------- LIFE COST ---------------- */
export function LifeCostScreen() {
  const { bills, subs, debts, grocery, apartment } = useStore();
  const groceryBudget = grocery.active?.budget || 0;
  const rent = bills.find((b) => /rent/i.test(b.name))?.amount ?? apartment.rent ?? 0;
  const utilities = sum(bills.filter((b) => !/rent/i.test(b.name)), (b) => b.amount);
  const lines = [['Rent', rent], ['Utilities & other bills', utilities], ['Groceries (budget)', groceryBudget], ['Subscriptions', sum(subs, (x) => (x.cycle === 'Yearly' ? x.amount / 12 : x.amount))], ['Debt payments', sum(debts.filter((d) => d.remaining > 0), (d) => d.monthly)]];
  const total = sum(lines, (l) => l[1]);
  return (
    <Screen title="Life cost" subtitle="Your recorded monthly cost of living, calculated from your data.">
      {lines.map(([k, v]) => <Row key={k} title={k} amount={peso(v)} />)}
      <View style={[m.card, { backgroundColor: C.primary, borderColor: C.primary, marginTop: SPACE.sm }]}>
        <Text style={{ color: C.onPrimaryMuted, fontSize: TYPE.xs }}>Estimated monthly cost</Text>
        <Text style={{ color: C.onPrimary, fontSize: TYPE.display, fontWeight: '800' }}>{peso(total)}</Text>
      </View>
    </Screen>
  );
}

/* ---------------- SETTINGS ---------------- */
const NOTIFY = [
  ['bills', 'Bills', 'receipt-outline', C.primary],
  ['rent', 'Tenant rent', 'home-outline', C.primary],
  ['subscriptions', 'Subscriptions', 'repeat-outline', C.gold],
  ['debts', 'Debt payments', 'card-outline', C.danger],
  ['groceries', 'Low grocery supplies', 'cart-outline', C.gold],
  ['inventory', 'Low business inventory', 'cube-outline', C.gold],
  ['leases', 'Lease expiration', 'document-text-outline', C.primary],
  ['goals', 'Savings goals', 'flag-outline', C.primary],
  ['business', 'Business payments', 'briefcase-outline', C.primary],
];
const REMIND_OPTIONS = [1, 2, 3, 7];

export function SettingsScreen({ navigation, phoneNotifications }) {
  const st = useStore();
  const { settings, toggleNotify, setReminderDays, resetAllData } = st;
  const { user, signOut } = useAuth();
  const { replay } = useOnboarding();

  const exportData = () => {
    const { accounts, txns, bills, paymentHistory, goals, grocery, businesses, budgets, subs, debts, household, checklists, apartment } = st;
    Share.share({ title: 'LifeLedger backup', message: JSON.stringify({ accounts, txns, bills, paymentHistory, goals, grocery, businesses, budgets, subs, debts, household, checklists, apartment }, null, 2) });
  };
  const wipe = () => Alert.alert('Reset all data?', 'This permanently clears everything you\'ve entered — personal and business. There\'s no undo, so export a backup first if you want to keep anything.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Reset everything', style: 'destructive', onPress: () => resetAllData(user?.id) }]);

  const initial = (user?.email || '?')[0]?.toUpperCase();

  return (
    <Screen maxWidth={780} title="Settings" subtitle="Account and reminders" onBack={navigation?.goBack}>
      <Group>
        <View style={m.account}>
          <View style={m.avatar}><Text style={m.avatarText}>{initial}</Text></View>
          <View style={{ flex: 1 }}>
            <Text style={m.accountEmail} numberOfLines={1}>{user?.email || 'Signed in'}</Text>
            <Text style={m.accountSub}>Synced across your devices when online</Text>
          </View>
        </View>
      </Group>
      <SignOutControl />

      {phoneNotifications}
      <SectionTitle>Remind me, before things are due</SectionTitle>
      {phoneNotifications ? <View style={{ marginBottom: SPACE.lg }}>
        <ResidentSelect label="Reminder lead time" value={settings.days} onChange={setReminderDays}
          options={REMIND_OPTIONS.map(days=>({value:days,label:days+' day'+(days===1?'':'s')}))}/>
      </View> : <View style={m.segRow}>
        {REMIND_OPTIONS.map((d) => {
          const on = settings.days === d;
          return (
            <Pressable key={d} onPress={() => setReminderDays(d)} style={[m.seg, on && m.segOn]}>
              <Text style={[m.segText, on && m.segTextOn]}>{d} day{d > 1 ? 's' : ''}</Text>
            </Pressable>
          );
        })}
      </View>}

      <SectionTitle>Notifications</SectionTitle>
      <Group>
        {NOTIFY.map(([k, label, icon, tint]) => (
          <GroupSwitch key={k} icon={icon} tint={tint} title={label} value={!!settings.notify[k]} onValueChange={() => toggleNotify(k)} />
        ))}
      </Group>

      <SectionTitle>Appearance</SectionTitle>
      <Group><View style={{padding: SPACE.md}}><AppearancePicker/></View></Group>
      <SectionTitle>Security</SectionTitle>
      <Group><GroupRow icon="shield-checkmark-outline" title="Account security" subtitle="Change password, recovery and signed-in account" onPress={() => navigation.navigate('AccountSecurity')} /></Group>
      <SectionTitle>Help</SectionTitle>
      <Group>
        <GroupRow icon="play-circle-outline" title="Replay guided tutorial" subtitle="Step-by-step introduction and usage examples" onPress={replay} />
        <GroupRow icon="help-circle-outline" title="Help and feature guides" subtitle="Detailed instructions for each LifeLedger module" onPress={() => navigation.navigate('Help')} />
      </Group>

      <SectionTitle>Your data</SectionTitle>
      <Group>
        <GroupRow icon="download-outline" title="Export a backup" subtitle="Everything, as a JSON file you can keep" onPress={exportData} />
        <GroupRow icon="trash-outline" title="Reset all data" subtitle="Permanently clear everything and start over" destructive onPress={wipe} />
      </Group>

      <Text style={m.footer}>LifeLedger — one place for your money, your home, and your hustle.{'\n'}Made with care. Version 1.0.0</Text>
    </Screen>
  );
}

const m = liveStyleSheet(() => StyleSheet.create({
  tile: { width: '48%', flexGrow: 1, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: SPACE.md },
  tileTitle: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink }, tileDesc: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: SPACE.md, marginBottom: SPACE.md },
  cardTitle: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink, marginBottom: SPACE.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.sm },
  check: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  cal: { flexDirection: 'row', flexWrap: 'wrap', backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R, padding: SPACE.xs },
  calHead: { width: `${100 / 7}%`, textAlign: 'center', fontSize: TYPE.xs, fontWeight: '700', color: C.muted, paddingVertical: SPACE.xs },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 99 },
  cellText: { fontSize: TYPE.xs, color: C.ink }, dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.gold, marginTop: SPACE.xs },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: SPACE.md, paddingVertical: SPACE.md, fontSize: TYPE.sm, color: C.ink, backgroundColor: C.card },
  bubble: { maxWidth: '88%', padding: SPACE.md, borderRadius: 14, marginBottom: SPACE.sm },
  me: { alignSelf: 'flex-end', backgroundColor: C.primary }, bot: { alignSelf: 'flex-start', backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  note: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.sm, lineHeight: 17 },

  account: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md, paddingHorizontal: SPACE.md },
  avatar: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: C.onPrimary, fontWeight: '700', fontSize: TYPE.md },
  accountEmail: { fontSize: TYPE.sm, fontWeight: '600', color: C.ink },
  accountSub: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  signOut: { fontSize: TYPE.xs, fontWeight: '600', color: C.danger },

  segRow: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.xl },
  seg: { flex: 1, alignItems: 'center', paddingVertical: SPACE.sm, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, backgroundColor: C.card },
  segOn: { backgroundColor: C.primary, borderColor: C.primary },
  segText: { fontSize: TYPE.xs, fontWeight: '600', color: C.ink },
  segTextOn: { color: C.onPrimary },

  footer: { fontSize: TYPE.xs, color: C.muted, textAlign: 'center', lineHeight: 17, marginTop: SPACE.xs, marginBottom: SPACE.sm },
}));
