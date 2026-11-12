import { SPACE, TYPE } from './theme';
import { liveStyleSheet } from './theme';
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native';
import { useStore } from './store';
import { C, R, peso, fmtDate, todayISO, addDays } from './theme';
import { Stat, StatGrid, Pill, Btn, Empty, FormSheet } from './ui';
import { Section, sum } from './generic';

const BOOKING_FIELDS = [
  { key: 'guest', label: 'Guest name' },
  { key: 'checkIn', label: 'Check-in date (YYYY-MM-DD)', default: todayISO() },
  { key: 'checkInTime', label: 'Check-in time', placeholder: 'e.g. 2:00 PM', default: '2:00 PM' },
  { key: 'checkOut', label: 'Check-out date (YYYY-MM-DD)', default: addDays(1) },
  { key: 'checkOutTime', label: 'Check-out time', placeholder: 'e.g. 11:00 AM', default: '11:00 AM' },
  { key: 'rate', label: 'Total payment for the stay (₱)', numeric: true },
  { key: 'deposit', label: 'Security deposit (₱)', numeric: true, default: 0 },
];

function BookingCard({ b, onToggleDeposit, onTogglePayment, onReturnDeposit, onEdit, onDelete }) {
  const longPress = () => Alert.alert(b.guest, undefined, [
    { text: 'Edit', onPress: onEdit },
    { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Delete this booking?', 'This can’t be undone.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDelete }]) },
    { text: 'Cancel', style: 'cancel' },
  ]);
  return (
    <Pressable onLongPress={longPress} style={s.card}>
      <View style={s.cardTop}>
        <Text style={s.guest}>{b.guest}</Text>
        <Text style={s.rate}>{peso(b.rate)}</Text>
      </View>
      <Text style={s.meta}>Check-in · {fmtDate(b.checkIn)}, {b.checkInTime}</Text>
      <Text style={s.meta}>Check-out · {fmtDate(b.checkOut)}, {b.checkOutTime}</Text>

      <View style={s.pillRow}>
        <Pressable onPress={onToggleDeposit}>
          <Pill tone={b.depositPaid ? 'ok' : 'warn'} text={`Deposit ${b.depositPaid ? 'paid' : 'unpaid'} · ${peso(b.deposit)}`} />
        </Pressable>
        <Pressable onPress={onTogglePayment}>
          <Pill tone={b.paymentPaid ? 'ok' : 'warn'} text={b.paymentPaid ? 'Payment received' : 'Payment pending'} />
        </Pressable>
        {b.depositPaid ? (
          b.depositReturned ? (
            <Pill tone="ok" text={b.deductionAmount > 0 ? `Returned (−${peso(b.deductionAmount)})` : 'Returned in full'} />
          ) : (
            <Pressable onPress={onReturnDeposit}><Pill tone="warn" text="Return deposit" /></Pressable>
          )
        ) : null}
      </View>
      {b.deductionNote ? <Text style={s.note}>Deduction note: {b.deductionNote}</Text> : null}
      <Text style={s.hint}>Long-press to edit or delete</Text>
    </Pressable>
  );
}

function MiniCalendar({ bookings }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const [sel, setSel] = useState(null);
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const iso = (d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const cells = [...Array(first).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const checkIns = new Set(bookings.map((b) => b.checkIn));
  const checkOuts = new Set(bookings.map((b) => b.checkOut));
  const selBookings = sel ? bookings.filter((b) => b.checkIn === sel || b.checkOut === sel) : [];

  return (
    <View style={s.calCard}>
      <View style={s.calHead}>
        <Pressable onPress={() => setCursor(new Date(y, m - 1, 1))} hitSlop={8}><Text style={s.navArrow}>‹</Text></Pressable>
        <Text style={s.monthLabel}>{cursor.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}</Text>
        <Pressable onPress={() => setCursor(new Date(y, m + 1, 1))} hitSlop={8}><Text style={s.navArrow}>›</Text></Pressable>
      </View>
      <View style={s.grid}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <Text key={i} style={s.dayHead}>{d}</Text>)}
        {cells.map((d, i) => {
          const ds = d ? iso(d) : null;
          const hasIn = ds && checkIns.has(ds);
          const hasOut = ds && checkOuts.has(ds);
          return (
            <Pressable key={i} disabled={!d} onPress={() => setSel(ds)} style={[s.cell, ds === sel && s.cellSel]}>
              {d ? <Text style={[s.cellText, ds === sel && { color: C.onPrimary }]}>{d}</Text> : null}
              <View style={s.dotsRow}>
                {hasIn ? <View style={[s.dot, { backgroundColor: ds === sel ? '#fff' : C.primary }]} /> : null}
                {hasOut ? <View style={[s.dot, { backgroundColor: ds === sel ? '#fff' : C.gold }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={s.legendRow}>
        <View style={s.legendItem}><View style={[s.dot, { backgroundColor: C.primary }]} /><Text style={s.legendText}>Check-in</Text></View>
        <View style={s.legendItem}><View style={[s.dot, { backgroundColor: C.gold }]} /><Text style={s.legendText}>Check-out</Text></View>
      </View>
      {sel ? (
        <View style={{ marginTop: SPACE.sm }}>
          <Text style={s.selLabel}>{fmtDate(sel)}</Text>
          {selBookings.length ? selBookings.map((b) => (
            <Text key={b.id} style={s.selItem}>
              {b.guest} — {b.checkIn === sel ? `checking in ${b.checkInTime}` : `checking out ${b.checkOutTime}`}
            </Text>
          )) : <Text style={s.selItem}>Nothing scheduled.</Text>}
        </View>
      ) : null}
    </View>
  );
}

export function ShortTermRentalWorkspace({ biz }) {
  const { addBizItem, patchBizItem, removeBizItem } = useStore();
  const bookings = biz.data?.bookings || [];
  const expenses = biz.data?.expenses || [];

  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null);
  const [returning, setReturning] = useState(null);

  const month = todayISO().slice(0, 7);
  const weekAhead = addDays(7).slice(0, 10);
  const thisMonth = bookings.filter((b) => b.checkIn.startsWith(month));
  const revenue = sum(thisMonth.filter((b) => b.paymentPaid), (b) => b.rate);
  const depositsHeld = sum(bookings.filter((b) => b.depositPaid && !b.depositReturned), (b) => b.deposit);
  const upcoming = bookings.filter((b) => b.checkIn >= todayISO() && b.checkIn <= weekAhead).length;

  const patch = (id, p) => patchBizItem('bookings', id, p);
  const editFields = editing ? BOOKING_FIELDS.map((f) => ({ ...f, default: editing[f.key] ?? f.default })) : [];

  return (
    <View>
      <View style={{ height: 14 }} />
      <StatGrid>
        <Stat label="Bookings this month" value={String(thisMonth.length)} />
        <Stat label="Revenue this month" value={peso(revenue)} color={C.primary} />
        <Stat label="Deposits held" value={peso(depositsHeld)} color={depositsHeld ? C.gold : undefined} />
        <Stat label="Check-ins this week" value={String(upcoming)} />
      </StatGrid>

      <MiniCalendar bookings={bookings} />

      <View style={s.listHead}>
        <Text style={s.listTitle}>Bookings</Text>
        <Btn small label="+ booking" onPress={() => setAdding(true)} />
      </View>
      {bookings.length ? bookings.map((b) => (
        <BookingCard
          key={b.id} b={b}
          onToggleDeposit={() => patch(b.id, { depositPaid: !b.depositPaid })}
          onTogglePayment={() => patch(b.id, { paymentPaid: !b.paymentPaid })}
          onReturnDeposit={() => setReturning(b)}
          onEdit={() => setEditing(b)}
          onDelete={() => removeBizItem('bookings', b.id)}
        />
      )) : <Empty text="No bookings yet." />}

      <Section
        title="Expenses" items={expenses} empty="No expenses recorded yet."
        fields={[{ key: 'desc', label: 'Description', placeholder: 'e.g. Cleaning fee' }, { key: 'amount', label: 'Amount (₱)', numeric: true }]}
        onAdd={(v) => addBizItem('expenses', { ...v, date: todayISO() })}
        onUpdate={(e, v) => patchBizItem('expenses', e.id, v)}
        onDelete={(e) => removeBizItem('expenses', e.id)}
        rowProps={(e) => ({ title: e.desc, meta: fmtDate(e.date), amount: peso(e.amount) })}
      />

      <FormSheet
        visible={adding} title="Add booking" fields={BOOKING_FIELDS} onClose={() => setAdding(false)}
        onSubmit={(v) => addBizItem('bookings', { ...v, depositPaid: false, paymentPaid: false, depositReturned: false, deductionAmount: 0, deductionNote: '' })}
      />
      <FormSheet
        visible={!!editing} title="Edit booking" submitLabel="Save changes" fields={editFields} onClose={() => setEditing(null)}
        onSubmit={(v) => { patch(editing.id, v); setEditing(null); }}
      />
      <FormSheet
        visible={!!returning} title="Return security deposit" submitLabel="Save" onClose={() => setReturning(null)}
        onSubmit={(v) => { patch(returning.id, { depositReturned: true, deductionAmount: v.deductionAmount || 0, deductionNote: v.deductionNote || '' }); setReturning(null); }}
        fields={[
          { key: 'deductionAmount', label: 'Amount deducted (₱) — leave 0 to return in full', numeric: true, default: 0 },
          { key: 'deductionNote', label: 'Reason, if any (e.g. damage)', required: false, placeholder: 'e.g. Broke a lamp — ₱500 deducted' },
        ]}
      />
    </View>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  listHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACE.xs, marginBottom: SPACE.sm },
  listTitle: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },

  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, padding: SPACE.md, marginBottom: SPACE.sm },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACE.xs },
  guest: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  rate: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  meta: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  pillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginTop: SPACE.sm },
  note: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.sm, fontStyle: 'italic' },
  hint: { fontSize: TYPE.xs, color: C.line, marginTop: SPACE.xs },

  calCard: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, padding: SPACE.md, marginBottom: SPACE.lg },
  calHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.sm },
  navArrow: { fontSize: TYPE.lg, fontWeight: '700', color: C.primary, paddingHorizontal: SPACE.sm },
  monthLabel: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayHead: { width: `${100 / 7}%`, textAlign: 'center', fontSize: TYPE.xs, fontWeight: '700', color: C.muted, paddingVertical: SPACE.xs },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 99 },
  cellSel: { backgroundColor: C.primary },
  cellText: { fontSize: TYPE.xs, color: C.ink },
  dotsRow: { flexDirection: 'row', gap: SPACE.xs, marginTop: SPACE.xs, height: 5 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legendRow: { flexDirection: 'row', gap: SPACE.lg, justifyContent: 'center', marginTop: SPACE.sm, paddingTop: SPACE.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: C.line },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: SPACE.xs },
  legendText: { fontSize: TYPE.xs, color: C.muted },
  selLabel: { fontSize: TYPE.xs, fontWeight: '700', color: C.ink, marginBottom: SPACE.xs },
  selItem: { fontSize: TYPE.xs, color: C.muted, marginBottom: SPACE.xs },
}));
