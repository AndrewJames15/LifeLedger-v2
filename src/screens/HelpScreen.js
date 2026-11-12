import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R } from '../theme';
import { Screen, SectionTitle } from '../ui';

const SECTIONS = [
  {
    category: 'Getting started',
    items: [
      { icon: 'compass-outline', title: 'How the app is laid out', summary: 'Five tabs, plus a More hub for everything else.',
        detail: 'The bottom bar has Home, Money, Bills, Grocery and Business — the things you\'ll open most. Everything else (Savings, Budget, Subscriptions, Debts, Household, Checklists, Apartment, Planner, Insights, the Assistant, and Settings) lives under the More tab.' },
      { icon: 'hand-left-outline', title: 'The long-press rule', summary: 'Long-press almost anything to edit or delete it.',
        detail: 'Bills, transactions, grocery items, accounts, goals, budgets, subscriptions, debts, household items, checklist items, business products/sales/expenses — long-pressing any of them opens Edit and Delete. It\'s the same gesture everywhere, so once you know it, you know it for the whole app. A few things (like a rental unit) use a quick tap instead for their main action — those still support long-press for edit/delete underneath.' },
      { icon: 'cloud-offline-outline', title: 'Works without signal', summary: 'Your accounts, transactions, bills and grocery list save instantly offline.',
        detail: 'Those four are stored on your device and sync to your account automatically once you\'re back online — no action needed. Everything else currently lives only on this device and isn\'t synced yet.' },
    ],
  },
  {
    category: 'Personal life',
    items: [
      { icon: 'home-outline', title: 'Home', summary: 'Your dashboard — balance, what\'s due, and reminders.',
        detail: 'Shows available money, this month\'s income/expenses/net, your accounts, what\'s due in the next 7 days, a combined business summary, an in-progress grocery trip if you have one, upcoming bills, reminders pulled from every module, and your top savings goals. The quick-action row lets you add a transaction, bill or goal, or jump straight into Grocery, Business or Insights.' },
      { icon: 'cash-outline', title: 'Money', summary: 'Accounts and transactions.',
        detail: 'Add as many accounts as you use (cash, bank, GCash, etc.) — note accounts can be renamed and rebalanced but not deleted, so transaction history never gets orphaned. Add income or expenses with a category and, if you have more than one account, which account it came from. Editing a transaction correctly re-adjusts the account balance, even if you move it to a different account.' },
      { icon: 'receipt-outline', title: 'Bills', summary: 'Recurring bills, with real payment history.',
        detail: 'Add a bill with an amount, due date and frequency. "Mark paid" opens a quick confirm (amount, date, and which account if you have more than one) — it actually deducts from that account and logs a permanent payment history entry below the list, not just a status flag. "Mark unpaid" undoes it: removes that payment from history and puts the money back. Overdue bills are highlighted in red automatically.' },
      { icon: 'cart-outline', title: 'Grocery', summary: 'One active trip, plus a History of finished trips.',
        detail: 'The Grocery screen has two tabs. "Current trip" is your one active list: tap items off as you grab them, and the "spent so far" card updates live and turns red if you go over budget. When you\'re done, tap "Finish trip": enter the total from your receipt (it starts at the estimate from your checked items), pick the expense category and the account it came from. The trip is recorded as a real expense — so it counts toward that month\'s spending, Insights, and your Budget — and it moves to the "History" tab while a fresh blank list starts on Current trip. History shows what you spent this month and every previous trip; tap one to see what you bought (finished trips are read-only so the recorded expense never drifts). Tap "Options" to rename a list or discard it; long-press an item on the current trip to edit or remove it. A deleted past trip\'s expense stays in Money until you remove it there.' },
      { icon: 'flag-outline', title: 'Savings goals', summary: 'Named targets with a progress bar.',
        detail: 'Add a goal with a target amount and how much you\'ve already saved. Long-press to update the saved amount as you go, or to delete the goal.' },
      { icon: 'stats-chart-outline', title: 'Budget', summary: 'Monthly limits per spending category.',
        detail: 'Add a category with a monthly limit — it matches transactions by their Category field. You\'ll see a warning once you\'ve used 80% of a category, and it turns red at 100%.' },
      { icon: 'repeat-outline', title: 'Subscriptions', summary: 'Every recurring service, with renewal dates.',
        detail: 'Shows combined monthly and annual cost across everything you\'ve added. Set a subscription to Monthly or Yearly billing and its renewal date, and it\'ll show up in reminders if it\'s renewing soon.' },
      { icon: 'card-outline', title: 'Debt & Loans', summary: 'Balances, monthly payments, and real payment history.',
        detail: 'Add a debt with its total and remaining balance plus the monthly payment. "Log payment" opens a quick confirm (amount, date, account) — it deducts from that account, reduces the remaining balance, and adds a permanent entry to the payment history list below.' },
      { icon: 'cube-outline', title: 'Household', summary: 'Supplies that quietly run low.',
        detail: 'Set a quantity and a minimum stock level for things like rice or detergent — use the − and + buttons to adjust as you use them. Anything at or below its minimum is flagged as low stock, both here and in Home\'s reminders.' },
      { icon: 'business-outline', title: 'Apartment', summary: 'Lease details in one place.',
        detail: 'Rent, deposit, landlord, lease dates and utility responsibilities. If your lease is ending within 90 days, it shows up as a Home reminder automatically.' },
      { icon: 'checkbox-outline', title: 'Checklists', summary: 'Reusable lists for life events.',
        detail: 'Start a new checklist blank or from a template (Moving out, First job, Starting a business, Move-in). Tap an item to check it off; long-press it to edit the text or delete it. Tap the checklist\'s title to rename or delete the whole list.' },
      { icon: 'calendar-outline', title: 'Planner', summary: 'A calendar combining every due date you have.',
        detail: 'Pulls together bill due dates, subscription renewals, debt payments, tenant rent, invoices, bookings and your lease end date into one monthly calendar with a day-by-day and upcoming view.' },
    ],
  },
  {
    category: 'Business Manager',
    items: [
      { icon: 'add-circle-outline', title: 'Adding a business', summary: 'Name it, pick a type, get a matching workspace.',
        detail: 'Tap "+ Add" in Business, give it a name, then choose what kind it is: Selling Products, Food, Rental Property, Service, Freelance/Digital, or Other. The type decides which tools you get — a rental business sees Units and Tenants, a food business sees Menu and Ingredients, and so on. You can run as many businesses as you want.' },
      { icon: 'swap-horizontal-outline', title: 'Switching between businesses', summary: 'Tap a business\'s tab to make it active.',
        detail: 'The chips at the top of the Business screen list every business you run. Long-press one to rename or delete it. Deleting removes that business\'s records only — nothing else is touched.' },
      { icon: 'pricetag-outline', title: 'Selling Products', summary: 'Products, sales, inventory, expenses.',
        detail: 'Add products with a cost and selling price — profit and low-stock warnings are calculated automatically. Recording a sale reduces stock; editing or deleting a sale adjusts stock back correctly.' },
      { icon: 'fast-food-outline', title: 'Food Business', summary: 'Menu, orders, ingredients.',
        detail: 'Each menu item shows its margin automatically. Orders reduce against what you\'ve recorded, and ingredients below their minimum are flagged low-stock, same as Household.' },
      { icon: 'key-outline', title: 'Rental Property', summary: 'Long-term units, or short-term stays.',
        detail: 'Choosing Rental Property asks one more question: Long-term (apartment/unit) or Short-term stays. Long-term gives you Units and Tenants — tap a unit to cycle its status, and rent payments show paid/pending/overdue with a one-tap "Mark paid". Short-term gives you a bookings calendar instead, with guest name, check-in/check-out dates and times, monthly revenue stats, and a payment checklist per booking (deposit paid, payment received, and whether the security deposit has been returned — with a note field for any deduction). Both track expenses separately.' },
      { icon: 'construct-outline', title: 'Service Business', summary: 'Services, bookings, payments.',
        detail: 'Add your services with a fee, then book customers against them. "Done & paid" marks a booking completed and counts it toward revenue.' },
      { icon: 'laptop-outline', title: 'Freelance / Digital', summary: 'Clients, invoices, payment status.',
        detail: 'Invoices move from Draft → Sent → Paid, and automatically show as overdue once the due date passes without payment.' },
    ],
  },
  {
    category: 'Tools',
    items: [
      { icon: 'trending-up-outline', title: 'Insights', summary: 'A monthly breakdown and data-based suggestions.',
        detail: 'A 6-month cash flow chart, a category breakdown of this month\'s spending, and a short list of things worth a glance — overdue bills, budgets running hot, income vs. spending, and a few others — all computed from what you\'ve actually recorded, not generic tips.' },
      { icon: 'chatbubble-ellipses-outline', title: 'Life Assistant', summary: 'Ask it about your own data.',
        detail: 'Try "What bills are due this week?", "How much did my business make?", or "Show me my savings goals." It summarizes what you\'ve recorded — it won\'t give financial, legal or tax advice.' },
      { icon: 'calculator-outline', title: 'Can I afford this?', summary: 'Shows the numbers for a planned purchase.',
        detail: 'Enter an item and a price to see your available money, upcoming bills, and what\'s left after — factually, with no buy/don\'t-buy verdict.' },
      { icon: 'pricetags-outline', title: 'Life cost', summary: 'Your estimated monthly cost of living.',
        detail: 'Adds up rent, other bills, your grocery budget, subscriptions and debt payments from what\'s already in the app — nothing to enter manually.' },
    ],
  },
  {
    category: 'Account & settings',
    items: [
      { icon: 'log-in-outline', title: 'Signing in', summary: 'Email/password, Google, or a password reset.',
        detail: 'Forgot your password? Tap "Forgot password?" on the login screen — the reset link reopens the app on the same device you requested it from. "Continue with Google" signs you in without a password at all.' },
      { icon: 'notifications-outline', title: 'Notifications', summary: 'Choose what you get reminded about, and when.',
        detail: 'In Settings, set how many days ahead you want a heads-up, and toggle which categories (bills, rent, subscriptions, low stock, and more) you want reminders for.' },
      { icon: 'download-outline', title: 'Backup & starting over', summary: 'Export everything, or reset the app completely.',
        detail: '"Export a backup" shares everything as a JSON file you can keep. "Reset all data" permanently clears every record, personal and business, so you can start from a blank slate — there\'s no undo, so export first if you want to keep anything.' },
    ],
  },
];

function Item({ icon, title, summary, detail, open, onPress, last }) {
  return (
    <Pressable onPress={onPress} style={[s.row, !last && s.rowBorder]}>
      <View style={s.rowTop}>
        <View style={s.icon}><Ionicons name={icon} size={16} color={C.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.summary}>{summary}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={C.muted} />
      </View>
      {open ? <Text style={s.detail}>{detail}</Text> : null}
    </Pressable>
  );
}

export function HelpScreen() {
  const [open, setOpen] = useState(() => new Set());
  const toggle = (key) => setOpen((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });

  return (
    <Screen title="Help & Tutorial" subtitle="How to use every feature — tap any row to expand it.">
      {SECTIONS.map((sec) => (
        <View key={sec.category}>
          <SectionTitle>{sec.category}</SectionTitle>
          <View style={s.card}>
            {sec.items.map((it, i) => {
              const key = `${sec.category}|${it.title}`;
              return (
                <Item key={key} {...it} last={i === sec.items.length - 1} open={open.has(key)} onPress={() => toggle(key)} />
              );
            })}
          </View>
        </View>
      ))}
      <Text style={s.footer}>Still stuck on something? Ask the Life Assistant, under Tools.</Text>
    </Screen>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, overflow: 'hidden' },
  row: { paddingHorizontal: SPACE.md, paddingVertical: SPACE.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  icon: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.primaryDim, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: TYPE.sm, fontWeight: '600', color: C.ink },
  summary: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  detail: { fontSize: TYPE.xs, color: C.ink, lineHeight: 19, marginTop: SPACE.sm, paddingLeft: SPACE['2xl'] },
  footer: { fontSize: TYPE.xs, color: C.muted, textAlign: 'center', marginTop: SPACE.lg, marginBottom: SPACE.sm, lineHeight: 17 },
}));
