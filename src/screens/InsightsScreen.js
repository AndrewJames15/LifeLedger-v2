import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useStore } from '../store';
import { bizSummary } from '../workspaces';
import { C, R, peso, todayISO } from '../theme';
import { Screen, SectionTitle, Stat, StatGrid } from '../ui';
import { sum } from '../generic';

const MONTH_ABBR = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SEVERITY = { high: 0, medium: 1, low: 2 };

function lastNMonths(n) {
  const out = [];
  const base = new Date();
  base.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
    out.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, label: MONTH_ABBR[d.getMonth()] });
  }
  return out;
}

// Cohesive two-hue palette (primary/gold at decreasing opacity) rather than
// a grab-bag of chart-library rainbow colors — keeps it feeling designed.
function swatch(i) {
  const bases = [C.primary, C.gold];
  const alphas = ['FF', 'CC', '99', '77'];
  return bases[i % 2] + alphas[Math.floor(i / 2) % alphas.length];
}

function buildSuggestions({ txns, bills, subs, debts, goals, businesses, budgets, income, expenses, net, avail, month }) {
  const out = [];
  const spentOf = (c) => sum(txns.filter((t) => t.type === 'expense' && t.date.startsWith(month) && (t.cat || '').toLowerCase() === c.toLowerCase()), (t) => t.amount);

  budgets.forEach((b) => {
    const spent = spentOf(b.category);
    const pct = b.limit ? spent / b.limit : 0;
    if (pct >= 1) out.push({ icon: 'alert-circle-outline', tone: C.danger, sev: 'high', title: `${b.category} budget is over`, detail: `${peso(spent)} spent of ${peso(b.limit)} — ${peso(spent - b.limit)} over so far.` });
    else if (pct >= 0.85) out.push({ icon: 'speedometer-outline', tone: C.gold, sev: 'medium', title: `${b.category} budget is close`, detail: `${Math.round(pct * 100)}% used — ${peso(b.limit - spent)} left for the rest of the month.` });
  });

  const overdue = bills.filter((b) => b.status === 'overdue');
  if (overdue.length) {
    const oldest = [...overdue].sort((a, b) => a.due.localeCompare(b.due))[0];
    out.push({ icon: 'receipt-outline', tone: C.danger, sev: 'high', title: `${overdue.length} overdue bill${overdue.length > 1 ? 's' : ''}`, detail: `${peso(sum(overdue, (b) => b.amount))} total — oldest is ${oldest.name}, due ${oldest.due}.` });
  }

  if (net < 0 && income > 0) {
    out.push({ icon: 'trending-down-outline', tone: C.danger, sev: 'high', title: 'Spending is ahead of income', detail: `${peso(Math.abs(net))} more has gone out than come in so far this month.` });
  }

  const weekAhead = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
  const dueThisWeek = sum(bills.filter((b) => b.status !== 'paid' && b.due <= weekAhead), (b) => b.amount)
    + sum(subs.filter((x) => x.renew <= weekAhead), (x) => x.amount)
    + sum(debts.filter((d) => d.remaining > 0 && d.due && d.due <= weekAhead), (d) => d.monthly);
  if (dueThisWeek > avail) {
    out.push({ icon: 'calendar-outline', tone: C.danger, sev: 'high', title: 'This week adds up to more than what\'s available', detail: `${peso(dueThisWeek)} due in the next 7 days vs. ${peso(avail)} on hand.` });
  }

  const subMonthly = sum(subs, (x) => (x.cycle === 'Yearly' ? x.amount / 12 : x.amount));
  if (income > 0 && subMonthly / income > 0.08) {
    out.push({ icon: 'repeat-outline', tone: C.gold, sev: 'medium', title: 'Subscriptions are a decent slice of income', detail: `${peso(subMonthly)}/month is about ${Math.round((subMonthly / income) * 100)}% of this month's income so far.` });
  }

  const emergencyGoal = goals.find((g) => /emergency/i.test(g.name));
  const avgMonthlyExpense = (() => {
    const months = lastNMonths(3).map((m) => m.key);
    const totals = months.map((k) => sum(txns.filter((t) => t.type === 'expense' && t.date.startsWith(k)), (t) => t.amount));
    const nonZero = totals.filter((x) => x > 0);
    return nonZero.length ? sum(nonZero, (x) => x) / nonZero.length : expenses;
  })();
  if (emergencyGoal && avgMonthlyExpense > 0 && emergencyGoal.current < avgMonthlyExpense * 3) {
    out.push({ icon: 'shield-outline', tone: C.gold, sev: 'medium', title: 'Emergency fund is under 3 months of expenses', detail: `${peso(emergencyGoal.current)} saved vs. roughly ${peso(avgMonthlyExpense * 3)} for 3 months of typical spending.` });
  }

  businesses.forEach((b) => {
    const f = bizSummary(b);
    if (f.revenue + f.expenses > 0 && f.revenue - f.expenses < 0) {
      out.push({ icon: 'briefcase-outline', tone: C.gold, sev: 'medium', title: `${b.name} is net negative`, detail: `${peso(f.revenue)} revenue against ${peso(f.expenses)} expenses recorded so far.` });
    }
  });

  if (net > 0) {
    const activeDebts = debts.filter((d) => d.remaining > 0).sort((a, b) => a.remaining - b.remaining);
    if (activeDebts.length) {
      const d = activeDebts[0];
      out.push({ icon: 'card-outline', tone: C.primary, sev: 'low', title: `${d.name} is close to paid off`, detail: `${peso(d.remaining)} remaining — some of this month's ${peso(net)} surplus could speed that up.` });
    }
    const openGoal = goals.find((g) => g.current < g.target);
    if (openGoal) {
      const pct = Math.round((openGoal.current / openGoal.target) * 100);
      out.push({ icon: 'flag-outline', tone: C.primary, sev: 'low', title: `${openGoal.name} is at ${pct}%`, detail: `This month's ${peso(net)} surplus is an option to put toward it.` });
    }
  }

  return out.sort((a, b) => SEVERITY[a.sev] - SEVERITY[b.sev]).slice(0, 6);
}

export function InsightsScreen() {
  const { accounts, txns, bills, subs, debts, goals, businesses, budgets, household } = useStore();
  const avail = sum(accounts, (a) => a.balance);
  const month = todayISO().slice(0, 7);
  const monthTxns = txns.filter((t) => t.date.startsWith(month));
  const income = sum(monthTxns.filter((t) => t.type === 'income'), (t) => t.amount);
  const expenses = sum(monthTxns.filter((t) => t.type === 'expense'), (t) => t.amount);
  const net = income - expenses;

  const months = lastNMonths(6);
  const flow = months.map((m) => {
    const mt = txns.filter((t) => t.date.startsWith(m.key));
    return { ...m, income: sum(mt.filter((t) => t.type === 'income'), (t) => t.amount), expense: sum(mt.filter((t) => t.type === 'expense'), (t) => t.amount) };
  });
  const maxFlow = Math.max(1, ...flow.map((f) => Math.max(f.income, f.expense)));

  const byCat = {};
  monthTxns.filter((t) => t.type === 'expense').forEach((t) => { const c = t.cat || 'Other'; byCat[c] = (byCat[c] || 0) + t.amount; });
  let catList = Object.entries(byCat).sort((a, b) => b[1] - a[1]).map(([name, amount]) => ({ name, amount }));
  if (catList.length > 5) {
    const top = catList.slice(0, 4);
    const rest = sum(catList.slice(4), (c) => c.amount);
    catList = [...top, { name: 'Other', amount: rest }];
  }
  const catTotal = sum(catList, (c) => c.amount) || 1;

  const suggestions = buildSuggestions({ txns, bills, subs, debts, goals, businesses, budgets, household, income, expenses, net, avail, month });

  return (
    <Screen title="Insights" subtitle="How this month looks, and a few things worth a glance.">
      <StatGrid>
        <Stat label="Available cash" value={peso(avail)} color={C.primary} />
        <Stat label="Expenses this month" value={peso(expenses)} color={C.danger} />
      </StatGrid>

      <SectionTitle>Cash flow — last 6 months</SectionTitle>
      <View style={s.card}>
        <View style={s.barsRow}>
          {flow.map((f) => (
            <View key={f.key} style={s.barCol}>
              <View style={s.barPair}>
                <View style={[s.bar, { height: Math.max(3, (f.income / maxFlow) * 86), backgroundColor: C.primary }]} />
                <View style={[s.bar, { height: Math.max(3, (f.expense / maxFlow) * 86), backgroundColor: C.danger }]} />
              </View>
              <Text style={s.barLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
        <View style={s.legendRow}>
          <View style={s.legendItem}><View style={[s.dot, { backgroundColor: C.primary }]} /><Text style={s.legendText}>Income</Text></View>
          <View style={s.legendItem}><View style={[s.dot, { backgroundColor: C.danger }]} /><Text style={s.legendText}>Expenses</Text></View>
        </View>
      </View>

      <SectionTitle>Where it went this month</SectionTitle>
      <View style={s.card}>
        {catList.length ? (
          <>
            <View style={s.stackBar}>
              {catList.map((c, i) => <View key={c.name} style={{ flex: c.amount / catTotal, backgroundColor: swatch(i), height: '100%' }} />)}
            </View>
            <View style={{ marginTop: SPACE.md }}>
              {catList.map((c, i) => (
                <View key={c.name} style={s.catRow}>
                  <View style={[s.dot, { backgroundColor: swatch(i) }]} />
                  <Text style={s.catName}>{c.name}</Text>
                  <Text style={s.catPct}>{Math.round((c.amount / catTotal) * 100)}%</Text>
                  <Text style={s.catAmt}>{peso(c.amount)}</Text>
                </View>
              ))}
            </View>
          </>
        ) : <Text style={s.empty}>No expenses recorded yet this month.</Text>}
      </View>

      <SectionTitle>{`Worth a look this ${new Date().toLocaleDateString('en-PH', { month: 'long' })}`}</SectionTitle>
      {suggestions.length ? suggestions.map((sg, i) => (
        <View key={i} style={[s.sugCard, { borderLeftColor: sg.tone }]}>
          <View style={[s.sugIcon, { backgroundColor: sg.tone + '1A' }]}><Ionicons name={sg.icon} size={16} color={sg.tone} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.sugTitle}>{sg.title}</Text>
            <Text style={s.sugDetail}>{sg.detail}</Text>
          </View>
        </View>
      )) : (
        <View style={[s.sugCard, { borderLeftColor: C.primary }]}>
          <View style={[s.sugIcon, { backgroundColor: C.primaryDim }]}><Ionicons name="checkmark-circle-outline" size={16} color={C.primary} /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.sugTitle}>Nothing urgent</Text>
            <Text style={s.sugDetail}>Everything's tracking fine so far this month.</Text>
          </View>
        </View>
      )}
    </Screen>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, padding: SPACE.lg, marginBottom: SPACE.xs },
  empty: { textAlign: 'center', color: C.muted, fontSize: TYPE.xs, paddingVertical: SPACE.sm },

  barsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', height: 110 },
  barCol: { alignItems: 'center', flex: 1 },
  barPair: { flexDirection: 'row', alignItems: 'flex-end', gap: SPACE.xs, height: 86 },
  bar: { width: 9, borderRadius: 3 },
  barLabel: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  legendRow: { flexDirection: 'row', gap: SPACE.lg, justifyContent: 'center', marginTop: SPACE.md, paddingTop: SPACE.md, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: TYPE.xs, color: C.muted },

  stackBar: { flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: C.line },
  catRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, paddingVertical: SPACE.xs },
  catName: { fontSize: TYPE.xs, color: C.ink, flex: 1 },
  catPct: { fontSize: TYPE.xs, color: C.muted, width: 36 },
  catAmt: { fontSize: TYPE.xs, fontWeight: '600', color: C.ink, width: 76, textAlign: 'right' },

  sugCard: { flexDirection: 'row', gap: SPACE.md, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderLeftWidth: 3, borderRadius: R, padding: SPACE.md, marginBottom: SPACE.sm },
  sugIcon: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  sugTitle: { fontSize: TYPE.sm, fontWeight: '600', color: C.ink },
  sugDetail: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs, lineHeight: 16.5 },
}));
