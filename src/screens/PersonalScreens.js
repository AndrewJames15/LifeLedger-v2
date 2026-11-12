// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React, { useState } from 'react';
import { AccountMenu } from '../AccountMenu';
import { QuickStartCard } from '../uiPolish';
import { useAuth } from '../auth';
import { useOnboarding } from '../onboarding';
import { View, Text, StyleSheet, Alert } from 'react-native';
import { useStore } from '../store';
import { bizSummary } from '../workspaces';
import { C, R, peso, fmtDate, todayISO } from '../theme';
import {
  Screen, SectionTitle, Row, Stat, StatGrid, Progress, Btn, BtnRow, Empty, FormSheet,
} from '../ui';
import { Section, sum, opts as genOpts } from '../generic';

const GoalRow = ({ g }) => {
  const pct = (g.current / g.target) * 100;
  return (
    <View style={{ marginBottom: SPACE.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACE.xs }}>
        <Text style={{ fontSize: TYPE.sm, fontWeight: '600', color: C.ink }}>{g.name}</Text>
        <Text style={{ fontSize: TYPE.xs, color: C.muted }}>{peso(g.current)} / {peso(g.target)}</Text>
      </View>
      <Progress pct={pct} />
    </View>
  );
};

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Still up';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}
function greetingIcon() {
  const h = new Date().getHours();
  if (h < 5) return '🌙';
  if (h < 12) return '🌅';
  if (h < 18) return '☀️';
  return '🌆';
}

/** Gives every Home section its own bordered card, so each list is clearly separated from its neighbors. */
const Block = ({ title, action, onAction, children }) => (
  <View style={hs.block}>
    <View style={hs.blockHead}>
      <Text style={hs.blockTitle}>{title}</Text>
      {action ? (
        <Text style={hs.blockAction} onPress={onAction}>{action}</Text>
      ) : null}
    </View>
    {children}
  </View>
);

const hs = liveStyleSheet(() => StyleSheet.create({
  hero: { backgroundColor: C.primary, borderRadius: R, padding: SPACE.lg, marginTop: SPACE.sm, marginBottom: SPACE.lg },
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  heroGreeting: { fontSize: TYPE.sm, fontWeight: '700', color: C.onPrimary },
  heroDate: { fontSize: TYPE.xs, color: C.onPrimaryMuted, marginTop: SPACE.xs },
  heroEmoji: { fontSize: TYPE.xl },
  heroLabel: { fontSize: TYPE.xs, color: C.onPrimaryMuted, marginTop: SPACE.lg },
  heroAmount: { fontSize: TYPE.display, fontWeight: '800', color: C.onPrimary, marginTop: SPACE.xs },
  block: {
    backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line,
    borderRadius: R, padding: SPACE.md, marginBottom: SPACE.md,
  },
  blockHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.sm },
  blockTitle: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  blockAction: { fontSize: TYPE.xs, fontWeight: '600', color: C.primary },
}));

/* ---------------- HOME ---------------- */
export function HomeScreen({ navigation }) {
  const {signOut}=useAuth();
  const {replay}=useOnboarding();
  const {
    accounts, txns, bills, goals, businesses, household, apartment, debts, subs, budgets, grocery,
    addTxn, addBill, addGoal,
  } = useStore();
  const [sheet, setSheet] = useState(null);

  const month = todayISO().slice(0, 7);
  const monthTxns = txns.filter((t) => t.date.startsWith(month));
  const income = sum(monthTxns.filter((t) => t.type === 'income'), (t) => t.amount);
  const expenses = sum(monthTxns.filter((t) => t.type === 'expense'), (t) => t.amount);
  const net = income - expenses;
  const avail = sum(accounts, (a) => a.balance);
  const saved = sum(goals, (g) => g.current);
  const upcoming = bills.filter((b) => b.status !== 'paid').sort((a, b) => a.due.localeCompare(b.due)).slice(0, 4);

  // "Due this week" across every recurring obligation we know about
  const weekAhead = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const dueThisWeek =
    sum(bills.filter((b) => b.status !== 'paid' && b.due <= weekAhead), (b) => b.amount) +
    sum(subs.filter((x) => x.renew <= weekAhead), (x) => (x.cycle === 'Yearly' ? x.amount : x.amount)) +
    sum(debts.filter((d) => d.remaining > 0 && d.due && d.due <= weekAhead), (d) => d.monthly);

  // Budget health
  const spentOf = (c) => sum(monthTxns.filter((t) => t.type === 'expense' && (t.cat || '').toLowerCase() === c.toLowerCase()), (t) => t.amount);
  const overBudget = budgets.filter((b) => spentOf(b.category) >= b.limit).length;
  const nearBudget = budgets.filter((b) => { const p = spentOf(b.category) / b.limit; return p >= 0.8 && p < 1; }).length;

  // Business portfolio
  const bizTotals = businesses.reduce((acc, b) => { const f = bizSummary(b); return { rev: acc.rev + f.revenue, exp: acc.exp + f.expenses }; }, { rev: 0, exp: 0 });

  // Low stock across every business that tracks inventory
  const lowStockCount = businesses.reduce((n, b) => {
    if (b.type === 'SELLING') return n + b.products.filter((p) => p.stock <= 4).length;
    if (b.type === 'FOOD') return n + (b.data?.ingredients || []).filter((i) => i.qty <= i.min).length;
    return n;
  }, 0);

  // Reminders, consolidated from every module
  const reminders = [];
  const overdueBills = bills.filter((b) => b.status === 'overdue').length;
  if (overdueBills) reminders.push({ title: `${overdueBills} overdue bill${overdueBills > 1 ? 's' : ''}`, meta: 'Open Bills to mark them paid', tone: 'overdue', nav: 'Bills' });
  const lowHousehold = household.filter((h) => h.qty <= h.min);
  if (lowHousehold.length) reminders.push({ title: `Low on ${lowHousehold.length} household item${lowHousehold.length > 1 ? 's' : ''}`, meta: lowHousehold.map((h) => h.name).join(', '), nav: 'Household' });
  if (lowStockCount) reminders.push({ title: `${lowStockCount} business item${lowStockCount > 1 ? 's' : ''} low on stock`, meta: 'Check your business workspace', nav: 'Business' });
  const soonSubs = subs.filter((x) => x.renew <= weekAhead);
  if (soonSubs.length) reminders.push({ title: `${soonSubs.length} subscription${soonSubs.length > 1 ? 's' : ''} renewing this week`, meta: soonSubs.map((x) => x.name).join(', '), nav: 'Subscriptions' });
  const soonDebts = debts.filter((d) => d.remaining > 0 && d.due && d.due <= weekAhead);
  if (soonDebts.length) reminders.push({ title: `${soonDebts.length} debt payment${soonDebts.length > 1 ? 's' : ''} due this week`, meta: soonDebts.map((d) => d.name).join(', '), nav: 'Debts' });
  const leaseDays = apartment.leaseEnd ? Math.ceil((new Date(apartment.leaseEnd) - new Date()) / 864e5) : null;
  if (leaseDays != null && leaseDays >= 0 && leaseDays <= 90) reminders.push({ title: `Lease ends in ${leaseDays} day${leaseDays === 1 ? '' : 's'}`, meta: apartment.name, nav: 'Apartment' });
  if (overBudget) reminders.push({ title: `${overBudget} budget categor${overBudget > 1 ? 'ies' : 'y'} over limit`, meta: 'Review your spending', tone: 'overdue', nav: 'Budget' });

  const groceryActive = !!grocery.active?.hasPending;
  const grocerySpent = grocery.active?.spent || 0;
  const groceryBudget = grocery.active?.budget || 0;

  return (
    <Screen>
      <View style={hs.hero}>
        <View style={hs.heroTop}>
          <View>
            <Text style={hs.heroGreeting}>{greeting()}</Text>
            <Text style={hs.heroDate}>
              {new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' })}
            </Text>
          </View>
          <View style={{alignItems:'flex-end',gap: SPACE.xs}}>
            <AccountMenu darkTrigger
              onProfile={() => navigation.navigate('Profile')}
              onSettings={() => navigation.navigate('Settings')}
              onSecurity={() => navigation.navigate('AccountSecurity')}
              onTutorial={replay}
              onSignOut={signOut}
            />
          </View>
        </View>
        <Text style={hs.heroLabel}>Available money</Text>
        <Text style={hs.heroAmount}>{peso(avail)}</Text>
      </View>

      {accounts.length === 0 ? <QuickStartCard context="personal-home" title="Welcome to LifeLedger"
        steps={['Create a money account to track your balance.', 'Record your first income or expense.', 'Add a bill or savings goal to plan ahead.']}
        actionLabel="Set up Money" onAction={() => navigation.navigate('Money')} /> : null}

      <StatGrid>
        <Stat label="Income this month" value={peso(income)} color={C.primary} />
        <Stat label="Expenses this month" value={peso(expenses)} color={C.danger} />
        <Stat label="Net this month" value={`${net >= 0 ? '+' : ''}${peso(net)}`} color={net >= 0 ? C.primary : C.danger} />
        <Stat label="Total savings" value={peso(saved)} />
      </StatGrid>

      <BtnRow>
        <Btn small label="+ Transaction" onPress={() => setSheet('txn')} />
        <Btn small ghost label="+ Bill" onPress={() => setSheet('bill')} />
        <Btn small ghost label="+ Goal" onPress={() => setSheet('goal')} />
        <Btn small ghost label="🛒 Grocery" onPress={() => navigation.navigate('Grocery')} />
        <Btn small ghost label="+ Business" onPress={() => navigation.navigate('Business')} />
        <Btn small ghost label="📈 Insights" onPress={() => navigation.navigate('Insights')} />
      </BtnRow>

      <Block title="Accounts" action="Money →" onAction={() => navigation.navigate('Money')}>
        {accounts.length
          ? accounts.map((a) => <Row key={a.id} title={a.name} amount={peso(a.balance)} />)
          : <Empty icon="wallet-outline" title="Your money accounts start here"
            text="Add a cash, bank, or e-wallet account to see your balances."
            actionLabel="Open Money" onAction={() => navigation.navigate('Money')} />}
      </Block>

      <Block title="Due this week">
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACE.xs }}>
          <Text style={{ fontSize: TYPE.xs, color: C.muted }}>Bills, subscriptions & debt payments</Text>
          <Text style={{ fontSize: TYPE.sm, fontWeight: '700', color: C.ink }}>{peso(dueThisWeek)}</Text>
        </View>
        <Progress pct={avail > 0 ? (dueThisWeek / avail) * 100 : 0} color={dueThisWeek > avail ? C.danger : C.primary} />
        <Text style={{ fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs }}>
          {dueThisWeek > avail ? "This is more than what's currently available." : `${peso(avail - dueThisWeek)} would be left after.`}
        </Text>
      </Block>

      {businesses.length ? (
        <Block title="Business portfolio" action="Business →" onAction={() => navigation.navigate('Business')}>
          <StatGrid>
            <Stat label="Combined revenue" value={peso(bizTotals.rev)} color={C.primary} />
            <Stat label="Combined net" value={peso(bizTotals.rev - bizTotals.exp)} color={bizTotals.rev - bizTotals.exp >= 0 ? C.primary : C.danger} />
          </StatGrid>
        </Block>
      ) : null}

      {groceryActive ? (
        <Block title="Grocery trip in progress" action="Grocery →" onAction={() => navigation.navigate('Grocery')}>
          <Row title={`${peso(grocerySpent)} spent so far`} meta={`of ${peso(groceryBudget)} budget`} progress={(grocerySpent / (groceryBudget || 1)) * 100} />
        </Block>
      ) : null}

      <Block title="Upcoming" action="see all" onAction={() => navigation.navigate('Bills')}>
        {upcoming.length ? upcoming.map((b) => (
          <Row key={b.id} title={b.name} meta={`Due ${fmtDate(b.due)}`} amount={peso(b.amount)} tone={b.status === 'overdue' ? 'overdue' : null} />
        )) : <Empty text="Nothing due — you're clear." />}
      </Block>

      {reminders.length ? (
        <Block title="Reminders">
          {reminders.map((r) => (
            <Row key={r.title} title={r.title} meta={r.meta} tone={r.tone} onPress={r.nav ? () => navigation.navigate(r.nav) : undefined} />
          ))}
        </Block>
      ) : null}

      <Block title="Savings progress" action="see all" onAction={() => navigation.navigate('Savings')}>
        {goals.length ? goals.slice(0, 2).map((g) => <GoalRow key={g.id} g={g} />) : <Empty icon="flag-outline" title="Start saving toward something"
          text="Create a savings goal and track your progress over time."
          actionLabel="Create a goal" onAction={() => setSheet('goal')} />}
      </Block>

      <Block title="Cost of living" action="Life cost →" onAction={() => navigation.navigate('LifeCost')}>
        <Row title="Estimated monthly cost" meta="Rent, bills, groceries, subscriptions & debt" amount={peso(expenses)} />
      </Block>

      <FormSheet visible={sheet === 'txn'} title="Add transaction" onClose={() => setSheet(null)} onSubmit={addTxn}
        fields={[
          { key: 'type', label: 'Type', default: 'expense', options: [{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }] },
          { key: 'desc', label: 'Description', placeholder: 'e.g. Groceries' },
          { key: 'amount', label: 'Amount (₱)', numeric: true },
          { key: 'cat', label: 'Category', placeholder: 'e.g. Food', required: false },
          ...(accounts.length > 1 ? [{ key: 'accountId', label: 'Account', default: accounts[0]?.id, options: genOpts(accounts, (a) => a.id, (a) => a.name) }] : []),
        ]} />
      <FormSheet visible={sheet === 'bill'} title="Add bill" onClose={() => setSheet(null)} onSubmit={addBill}
        fields={[
          { key: 'name', label: 'Bill name', placeholder: 'e.g. Rent' },
          { key: 'amount', label: 'Amount (₱)', numeric: true },
          { key: 'due', label: 'Due date (YYYY-MM-DD)', default: todayISO() },
        ]} />
      <FormSheet visible={sheet === 'goal'} title="Add savings goal" onClose={() => setSheet(null)} onSubmit={addGoal}
        fields={[
          { key: 'name', label: 'Goal name', placeholder: 'e.g. Vacation' },
          { key: 'target', label: 'Target amount (₱)', numeric: true },
        ]} />
    </Screen>
  );
}

/* ---------------- MONEY ---------------- */
export function MoneyScreen() {
  const { accounts, txns, addAccount, updateAccount, addTxn, updateTxn, deleteTxn } = useStore();
  const sorted = [...txns].sort((a, b) => b.date.localeCompare(a.date));
  const accName = (id) => accounts.find((a) => a.id === id)?.name || '—';

  return (
    <Screen title="Money" subtitle="Personal income & expenses, kept separate from your businesses. Long-press a row to edit or delete.">
      <Section
        title="Accounts" items={accounts} addLabel="+ account"
        fields={[
          { key: 'name', label: 'Account name', placeholder: 'e.g. Maya' },
          { key: 'type', label: 'Type', default: 'cash', options: [{ value: 'cash', label: 'Cash' }, { value: 'bank', label: 'Bank' }, { value: 'gcash', label: 'GCash' }, { value: 'maya', label: 'Maya' }, { value: 'savings', label: 'Savings' }] },
          { key: 'balance', label: 'Starting balance (₱)', numeric: true, default: 0 },
        ]}
        onAdd={addAccount} onUpdate={updateAccount}
        rowProps={(a) => ({ title: a.name, amount: peso(a.balance) })}
      />

      <Section
        title="Transactions" items={sorted} addLabel="+ transaction" empty="No transactions yet."
        fields={[
          { key: 'type', label: 'Type', default: 'expense', options: [{ value: 'expense', label: 'Expense' }, { value: 'income', label: 'Income' }] },
          { key: 'desc', label: 'Description', placeholder: 'e.g. Salary' },
          { key: 'amount', label: 'Amount (₱)', numeric: true },
          { key: 'cat', label: 'Category', required: false },
          ...(accounts.length > 1 ? [{ key: 'accountId', label: 'Account', default: accounts[0]?.id, options: genOpts(accounts, (a) => a.id, (a) => a.name) }] : []),
        ]}
        onAdd={addTxn} onUpdate={updateTxn} onDelete={deleteTxn}
        rowProps={(t) => ({
          title: t.desc, meta: `${t.cat}${accounts.length > 1 ? ' · ' + accName(t.accountId) : ''} · ${fmtDate(t.date)}`,
          right: <Text style={{ fontSize: TYPE.sm, fontWeight: '700', color: t.type === 'income' ? C.primary : C.ink }}>{t.type === 'income' ? '+' : '-'}{peso(t.amount)}</Text>,
        })}
      />
    </Screen>
  );
}

/* ---------------- BILLS ---------------- */
export function BillsScreen() {
  const { bills, accounts, paymentHistory, payBill, unpayBill, addBill, updateBill, deleteBill } = useStore();
  const [paying, setPaying] = useState(null); // bill being paid right now
  const overdue = sum(bills.filter((b) => b.status === 'overdue'), (b) => b.amount);
  const total = sum(bills, (b) => b.amount);
  const sorted = [...bills].sort((a, b) => a.due.localeCompare(b.due));
  const billHistory = paymentHistory.filter((h) => h.kind === 'bill');

  const confirmUnpay = (b) => Alert.alert('Undo this payment?', `This removes the linked transaction and restores the balance it came from.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Undo payment', style: 'destructive', onPress: () => unpayBill(b) },
  ]);

  return (
    <Screen title="Bills" subtitle="Rent, utilities and subscriptions in one place. Long-press to edit or delete.">
      <StatGrid>
        <Stat label="Overdue" value={peso(overdue)} color={C.danger} />
        <Stat label="Total this month" value={peso(total)} />
      </StatGrid>

      <Section
        title="All bills" items={sorted} addLabel="+ bill"
        fields={[
          { key: 'name', label: 'Bill name' },
          { key: 'amount', label: 'Amount (₱)', numeric: true },
          { key: 'due', label: 'Due date (YYYY-MM-DD)', default: todayISO() },
          { key: 'freq', label: 'Frequency', default: 'Monthly', options: [{ value: 'Monthly', label: 'Monthly' }, { value: 'Weekly', label: 'Weekly' }, { value: 'One-time', label: 'One-time' }] },
        ]}
        onAdd={addBill} onUpdate={updateBill} onDelete={deleteBill}
        rowProps={(b) => ({
          title: b.name, meta: `${b.freq} · due ${fmtDate(b.due)}`, amount: peso(b.amount),
          tone: b.status === 'overdue' ? 'overdue' : b.status === 'paid' ? 'paid' : null,
          right: b.status === 'paid'
            ? <Btn small ghost label="Mark unpaid" onPress={() => confirmUnpay(b)} />
            : <Btn small label="Mark paid" onPress={() => setPaying(b)} />,
        })}
      />

      <SectionTitle>Payment history</SectionTitle>
      {billHistory.length ? billHistory.slice(0, 20).map((h) => (
        <Row key={h.id} title={h.sourceName} meta={fmtDate(h.date)} amount={peso(h.amount)} />
      )) : <Empty text="No bills paid yet." />}

      <FormSheet
        visible={!!paying} title={paying ? `Pay — ${paying.name}` : ''} submitLabel="Confirm payment"
        onClose={() => setPaying(null)}
        onSubmit={(v) => { payBill(paying, v); setPaying(null); }}
        fields={paying ? [
          { key: 'amount', label: 'Amount (₱)', numeric: true, default: paying.amount },
          { key: 'date', label: 'Date paid (YYYY-MM-DD)', default: todayISO() },
          ...(accounts.length > 1 ? [{ key: 'accountId', label: 'Pay from', default: accounts[0]?.id, options: genOpts(accounts, (a) => a.id, (a) => a.name) }] : []),
        ] : []}
      />
    </Screen>
  );
}

/* ---------------- SAVINGS ---------------- */
export function SavingsScreen() {
  const { goals, addGoal, patchIn, removeFrom } = useStore();
  return (
    <Screen title="Savings goals" subtitle="Track progress toward what you're saving for. Long-press to edit or delete.">
      <Section
        title="Goals" items={goals} addLabel="+ goal" empty="No goals yet."
        fields={[
          { key: 'name', label: 'Goal name' },
          { key: 'target', label: 'Target amount (₱)', numeric: true },
          { key: 'current', label: 'Already saved (₱)', numeric: true, default: 0 },
        ]}
        onAdd={addGoal} onUpdate={(g, v) => patchIn('goals', g.id, v)} onDelete={(g) => removeFrom('goals', g.id)}
        rowProps={(g) => ({
          title: g.name, meta: `${Math.round((g.current / g.target) * 100)}% there`,
          amount: `${peso(g.current)} / ${peso(g.target)}`, progress: (g.current / g.target) * 100,
        })}
      />
    </Screen>
  );
}
