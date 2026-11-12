// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React, { useState, useRef } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useStore, BIZ_TYPES } from '../store';
import { Workspace } from '../workspaces';
import { ShortTermRentalWorkspace } from '../shortTermRental';
import { Section, opts as genOpts } from '../generic';
import { C, R, peso, fmtDate, todayISO } from '../theme';
import {
  Screen, SectionTitle, Row, Stat, StatGrid, Pill, Progress, Btn, BtnRow, Empty, FormSheet,
} from '../ui';

/* ---------------- GROCERY: one active trip + a separate History tab ---------------- */
const dateOf = (l) => l.completedOn || new Date(l.createdAt).toISOString().slice(0, 10);

export function GroceryScreen() {
  const {
    grocery, accounts, toggleGrocery, uncheckAll, addGroceryItem, updateGroceryItem, deleteGroceryItem, setGroceryBudget,
    switchGroceryList, finishGroceryTrip, renameGroceryList, deleteGroceryList,
  } = useStore();
  const [tab, setTab] = useState('current'); // 'current' | 'history'
  const [openTripId, setOpenTripId] = useState(null); // a finished trip being reviewed inside History
  const [sheet, setSheet] = useState(null);
  const [editing, setEditing] = useState(null);
  const [renamingList, setRenamingList] = useState(null);
  const scrollRef = useRef(null);

  const activeList = grocery.lists.find((l) => l.status === 'active');
  const pastTrips = grocery.lists.filter((l) => l.status === 'completed');
  const openTrip = pastTrips.find((l) => l.id === openTripId);

  const month = todayISO().slice(0, 7);
  const monthSpent = pastTrips.filter((l) => (l.completedOn || '').startsWith(month)).reduce((a, l) => a + (l.totalSpent || 0), 0);

  // grocery.items only ever holds ONE list's items (whichever was last loaded) — only trust it for the list it belongs to.
  const currentItems = activeList && grocery.viewingId === activeList.id ? grocery.items : [];
  const tripItems = openTrip && grocery.viewingId === openTrip.id ? grocery.items : [];

  const estimated = currentItems.filter((i) => i.checked).reduce((a, i) => a + i.est * i.qty, 0);
  const budget = activeList?.budget || 0;
  const over = estimated > budget;
  const done = currentItems.filter((i) => i.checked).length;
  const sortedCurrent = [...currentItems].sort((a, b) => Number(a.checked) - Number(b.checked));

  const goTab = (t) => {
    setTab(t);
    setOpenTripId(null);
    if (t === 'current' && activeList && grocery.viewingId !== activeList.id) switchGroceryList(activeList.id);
  };
  const openPastTrip = (l) => { setOpenTripId(l.id); switchGroceryList(l.id); scrollRef.current?.scrollTo({ y: 0, animated: true }); };
  const closePastTrip = () => { setOpenTripId(null); if (activeList) switchGroceryList(activeList.id); };

  const itemOptions = (item) => Alert.alert(item.name, undefined, [
    { text: 'Edit', onPress: () => setEditing(item) },
    { text: 'Delete', style: 'destructive', onPress: () => deleteGroceryItem(item) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const confirmDelete = (list, after) => Alert.alert(
    'Delete this list?',
    list.txnId
      ? `Its items go with it. The ${peso(list.totalSpent)} expense it recorded stays in your Money records — delete that there if you want it gone too.`
      : 'Its items go with it — this can’t be undone.',
    [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => { deleteGroceryList(list.id); after?.(); } }],
  );

  const currentOptions = () => activeList && Alert.alert(activeList.name, undefined, [
    { text: 'Rename', onPress: () => setRenamingList(activeList) },
    {
      text: 'Discard list', style: 'destructive',
      onPress: () => Alert.alert('Discard this list?', 'Its items are deleted and a fresh blank list is started.', [
        { text: 'Cancel', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: () => deleteGroceryList(activeList.id) },
      ]),
    },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const tripOptions = (l) => Alert.alert(l.name, undefined, [
    { text: 'Rename', onPress: () => setRenamingList(l) },
    { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(l, () => setOpenTripId(null)) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  const budgetCard = ({ label, amount, of, isOver, editable }) => (
    <View style={[g.card, isOver && { backgroundColor: C.danger }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={g.cardLabel}>{label}</Text>
        {editable ? <Pressable onPress={() => setSheet('budget')} hitSlop={10}><Text style={g.edit}>edit budget</Text></Pressable> : null}
      </View>
      <Text style={g.big}>{peso(amount)}</Text>
      <Text style={g.cardLabel}>of {peso(of)} budget</Text>
      <Progress pct={(amount / (of || 1)) * 100} color={C.onPrimary} track="rgba(255,255,255,0.28)" />
      <Text style={[g.cardLabel, { marginTop: SPACE.sm, fontWeight: '700', opacity: 1 }]}>
        {isOver ? `${peso(Math.abs(of - amount))} over budget` : `${peso(of - amount)} left to spend`}
      </Text>
    </View>
  );

  const itemRow = (i, readOnly) => (
    <Pressable key={i.id} disabled={readOnly}
      onPress={() => { Haptics.selectionAsync(); toggleGrocery(i.id); }}
      onLongPress={() => itemOptions(i)}
      style={[g.row, i.checked && { opacity: 0.5 }]}>
      <View style={[g.check, i.checked && { backgroundColor: C.primary, borderColor: C.primary }]}>
        {i.checked ? <Text style={{ color: C.onPrimary, fontSize: TYPE.xs }}>✓</Text> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[g.name, i.checked && { textDecorationLine: 'line-through' }]}>{i.name}</Text>
        <Text style={g.meta}>{i.qty > 1 ? `${i.qty} × ${peso(i.est)} each` : peso(i.est)}</Text>
      </View>
      <Text style={g.amt}>{peso(i.est * i.qty)}</Text>
    </Pressable>
  );

  return (
    <Screen scrollRef={scrollRef} title="Grocery" subtitle="One active trip at a time. Finish it and it moves to History.">
      <View style={g.segRow}>
        <Pressable onPress={() => goTab('current')} style={[g.seg, tab === 'current' && g.segOn]}>
          <Text style={[g.segText, tab === 'current' && g.segTextOn]}>Current trip</Text>
        </Pressable>
        <Pressable onPress={() => goTab('history')} style={[g.seg, tab === 'history' && g.segOn]}>
          <Text style={[g.segText, tab === 'history' && g.segTextOn]}>{`History${pastTrips.length ? ` (${pastTrips.length})` : ''}`}</Text>
        </Pressable>
      </View>

      {tab === 'current' ? (
        <>
          <View style={g.tripHead}>
            <View style={{ flex: 1 }}>
              <Text style={g.tripName}>{activeList?.name || 'Grocery Trip'}</Text>
              {activeList ? <Text style={g.listMeta}>Started {fmtDate(new Date(activeList.createdAt).toISOString().slice(0, 10))}</Text> : null}
            </View>
            <Text style={g.backLink} onPress={currentOptions}>Options</Text>
          </View>

          {budgetCard({ label: 'Spent so far', amount: estimated, of: budget, isOver: over, editable: true })}

          <View style={{ height: 16 }} />
          <BtnRow>
            <Btn small label="+ Add item" onPress={() => setSheet('item')} />
            <Btn small ghost label="Uncheck all" onPress={uncheckAll} />
            {currentItems.length ? <Btn small label="Finish trip" onPress={() => setSheet('finish')} /> : null}
          </BtnRow>

          <SectionTitle>{`List · ${done}/${currentItems.length} in cart`}</SectionTitle>
          {sortedCurrent.length ? sortedCurrent.map((i) => itemRow(i, false)) : <Empty icon="basket-outline" title="Your grocery list is empty"
            text="Add what you need, then check off items while shopping."
            actionLabel="Add an item" onAction={() => setSheet('item')} />}
        </>
      ) : openTrip ? (
        <>
          <Text style={g.backLink} onPress={closePastTrip}>‹ Back to history</Text>
          <View style={[g.tripHead, { marginTop: SPACE.sm }]}>
            <View style={{ flex: 1 }}>
              <Text style={g.tripName}>{openTrip.name}</Text>
              <Text style={g.listMeta}>{`Finished ${fmtDate(dateOf(openTrip))}${openTrip.txnId ? ' · recorded as an expense' : ''}`}</Text>
            </View>
            <Text style={g.backLink} onPress={() => tripOptions(openTrip)}>Options</Text>
          </View>

          {budgetCard({ label: 'Total spent', amount: openTrip.totalSpent, of: openTrip.budget, isOver: openTrip.totalSpent > openTrip.budget, editable: false })}

          <SectionTitle>{`Items · ${tripItems.filter((i) => i.checked).length}/${tripItems.length} bought`}</SectionTitle>
          {tripItems.length ? [...tripItems].sort((a, b) => Number(b.checked) - Number(a.checked)).map((i) => itemRow(i, true)) : <Empty text="This trip had no items." />}
        </>
      ) : (
        <>
          <StatGrid>
            <Stat label="Spent this month" value={peso(monthSpent)} color={monthSpent ? C.primary : undefined} />
            <Stat label="Trips finished" value={String(pastTrips.length)} />
          </StatGrid>
          <SectionTitle>Previous trips</SectionTitle>
          {pastTrips.length ? pastTrips.map((l) => (
            <Row key={l.id} title={l.name} meta={`Finished ${fmtDate(dateOf(l))} · budget ${peso(l.budget)}`}
              amount={peso(l.totalSpent)} onPress={() => openPastTrip(l)} onLongPress={() => tripOptions(l)} />
          )) : <Empty text="No finished trips yet. When you finish a trip it shows up here, with what you spent." />}
        </>
      )}

      <FormSheet visible={sheet === 'item'} title="Add grocery item" onClose={() => setSheet(null)} onSubmit={addGroceryItem}
        fields={[
          { key: 'name', label: 'Item', placeholder: 'e.g. Milk' },
          { key: 'est', label: 'Estimated price (₱)', numeric: true },
          { key: 'qty', label: 'Quantity', numeric: true, default: 1 },
        ]} />
      <FormSheet visible={!!editing} title="Edit item" submitLabel="Save changes" onClose={() => setEditing(null)}
        onSubmit={(v) => { updateGroceryItem(editing, v); setEditing(null); }}
        fields={editing ? [
          { key: 'name', label: 'Item', default: editing.name },
          { key: 'est', label: 'Estimated price (₱)', numeric: true, default: editing.est },
          { key: 'qty', label: 'Quantity', numeric: true, default: editing.qty },
        ] : []} />
      <FormSheet visible={sheet === 'budget'} title="Set budget for this trip" onClose={() => setSheet(null)}
        onSubmit={(v) => setGroceryBudget(v.budget)}
        fields={[{ key: 'budget', label: 'Budget for this trip (₱)', numeric: true, default: budget }]} />
      <FormSheet visible={sheet === 'finish'} title="Finish this trip" submitLabel="Finish & save to History" onClose={() => setSheet(null)}
        onSubmit={(v) => finishGroceryTrip(v).then(() => Alert.alert(
          'Trip finished',
          Number(v.amount) > 0 ? 'Saved to History and recorded as an expense.' : 'Saved to History. No expense was recorded because the total was 0.',
          [{ text: 'OK' }, { text: 'View history', onPress: () => goTab('history') }],
        ))}
        fields={[
          { key: 'amount', label: 'Total spent (₱) — match your receipt', numeric: true, default: estimated },
          { key: 'category', label: 'Expense category (counts toward that budget)', default: 'Groceries' },
          { key: 'date', label: 'Date (YYYY-MM-DD)', default: todayISO() },
          ...(accounts.length > 1 ? [{ key: 'accountId', label: 'Paid from', default: accounts[0]?.id, options: genOpts(accounts, (a) => a.id, (a) => a.name) }] : []),
        ]} />
      <FormSheet visible={!!renamingList} title="Rename list" submitLabel="Save" onClose={() => setRenamingList(null)}
        onSubmit={(v) => { renameGroceryList(renamingList.id, v.name); setRenamingList(null); }}
        fields={renamingList ? [{ key: 'name', label: 'List name', default: renamingList.name }] : []} />
    </Screen>
  );
}

/* ---------------- BUSINESS MANAGER ---------------- */
export function BusinessScreen() {
  const s = useStore();
  const {
    businesses, activeBizId, setActiveBiz, addBusiness, removeBusiness, renameBusiness,
    addProduct, updateProduct, removeProduct, addSale, updateSale, removeSale, addBizExpense, updateBizExpense, removeBizExpense,
  } = s;
  const [sheet, setSheet] = useState(null);
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState(null);
  const biz = businesses.find((b) => b.id === activeBizId);

  const longPressChip = (b) => Alert.alert(b.name, undefined, [
    { text: 'Rename', onPress: () => { setNewName(b.name); setSheet('rename'); setActiveBiz(b.id); } },
    { text: 'Delete', style: 'destructive', onPress: () => Alert.alert('Delete business?', `${b.name} and all of its records will be removed.`, [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: () => removeBusiness(b.id) }]) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  return (
    <Screen title="Business Manager" subtitle="Each business gets its own tools, based on what kind of business it is. Long-press a tab to rename or delete it.">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: SPACE.sm, paddingVertical: SPACE.xs }}>
        {businesses.map((b) => (
          <Pressable key={b.id} onPress={() => setActiveBiz(b.id)} onLongPress={() => longPressChip(b)} style={[bz.chip, b.id === activeBizId && bz.chipOn]}>
            <Text style={[bz.chipText, b.id === activeBizId && { color: C.onPrimary }]}>
              {b.type === 'RENTAL' && b.rentalKind === 'SHORT_TERM' ? '🛏️' : BIZ_TYPES[b.type].icon} {b.name}
            </Text>
          </Pressable>
        ))}
        <Pressable onPress={() => setSheet('type')} style={bz.chip}><Text style={bz.chipText}>+ Add</Text></Pressable>
      </ScrollView>

      {!biz ? (
        <View style={{ alignItems: 'center', paddingTop: SPACE['2xl'] }}>
          <Empty icon="briefcase-outline" title="Create your first business"
            text="Choose a business type to open inventory, sales, rental, or service tools." />
          <Btn label="+ Add business" onPress={() => setSheet('type')} />
        </View>
      ) : biz.type === 'SELLING' ? (
        <SellingWorkspace
          biz={biz} onSheet={setSheet}
          addProduct={addProduct} updateProduct={updateProduct} removeProduct={removeProduct}
          addSale={addSale} updateSale={updateSale} removeSale={removeSale}
          addBizExpense={addBizExpense} updateBizExpense={updateBizExpense} removeBizExpense={removeBizExpense}
        />
      ) : biz.type === 'RENTAL' && biz.rentalKind === 'SHORT_TERM' ? (
        <ShortTermRentalWorkspace biz={biz} />
      ) : (
        <Workspace biz={biz} />
      )}

      {/* Step 1: name + pick type */}
      <FormSheet visible={sheet === 'type'} title="Add business" submitLabel="Choose type →"
        onClose={() => setSheet(null)}
        onSubmit={(v) => { setNewName(v.name); setTimeout(() => setSheet('typepick'), 350); }}
        fields={[{ key: 'name', label: 'Business name', placeholder: "e.g. AJ's Food Corner" }]} />
      {/* Step 2: pick type — Rental goes to one more step (step 3) before creating */}
      <FormSheet visible={sheet === 'typepick'} title="What kind of business?" submitLabel="Continue"
        onClose={() => setSheet(null)}
        onSubmit={(v) => {
          if (v.type === 'RENTAL') { setNewType(v.type); setTimeout(() => setSheet('rentalkind'), 350); }
          else addBusiness(newName || 'New business', v.type);
        }}
        fields={[{ key: 'type', label: 'Type', default: 'SELLING',
          options: Object.entries(BIZ_TYPES).map(([value, t]) => ({ value, label: `${t.icon} ${t.label}` })) }]} />
      {/* Step 3: only for Rental Property — long-term unit, or short-term stays */}
      <FormSheet visible={sheet === 'rentalkind'} title="What kind of rental?" submitLabel="Create workspace"
        onClose={() => setSheet(null)}
        onSubmit={(v) => addBusiness(newName || 'New business', 'RENTAL', v.rentalKind)}
        fields={[{ key: 'rentalKind', label: 'Rental type', default: 'APARTMENT',
          options: [
            { value: 'APARTMENT', label: '🏠 Long-term (apartment / unit)' },
            { value: 'SHORT_TERM', label: '🛏️ Short-term stays' },
          ] }]} />
      {/* Rename */}
      <FormSheet visible={sheet === 'rename'} title="Rename business" submitLabel="Save"
        onClose={() => setSheet(null)}
        onSubmit={(v) => biz && renameBusiness(biz.id, v.name)}
        fields={[{ key: 'name', label: 'Business name', default: newName }]} />
    </Screen>
  );
}

function SellingWorkspace({ biz, onSheet, addProduct, updateProduct, removeProduct, addSale, updateSale, removeSale, addBizExpense, updateBizExpense, removeBizExpense }) {
  const revenue = biz.sales.reduce((a, x) => a + x.total, 0);
  const expenses = biz.expenses.reduce((a, x) => a + x.amount, 0);
  const cogs = biz.sales.reduce((a, sale) => {
    const p = biz.products.find((pp) => pp.name === sale.product);
    return a + (p ? p.cost * sale.qty : 0);
  }, 0);
  const net = revenue - expenses - cogs;
  const low = biz.products.filter((p) => p.stock <= 4).length;

  return (
    <View>
      <View style={{ height: 14 }} />
      <StatGrid>
        <Stat label="Revenue" value={peso(revenue)} color={C.primary} />
        <Stat label="Expenses + cost" value={peso(expenses + cogs)} color={C.danger} />
        <Stat label="Net profit" value={peso(net)} color={net >= 0 ? C.primary : C.danger} />
        <Stat label="Low stock" value={`${low} item${low === 1 ? '' : 's'}`} />
      </StatGrid>

      <Section
        title="Products" items={biz.products} empty="No products yet."
        fields={[
          { key: 'name', label: 'Product name' },
          { key: 'price', label: 'Selling price (₱)', numeric: true },
          { key: 'cost', label: 'Cost (₱)', numeric: true },
          { key: 'stock', label: 'Starting stock', numeric: true, default: 0 },
        ]}
        onAdd={addProduct} onUpdate={updateProduct} onDelete={removeProduct}
        rowProps={(p) => ({
          title: p.name, meta: `Cost ${peso(p.cost)} · sells ${peso(p.price)}`,
          right: p.stock <= 4 ? <Pill tone={p.stock === 0 ? 'bad' : 'warn'} text={p.stock === 0 ? 'Out of stock' : 'Low stock'} /> : null,
          amount: `${p.stock} left`,
        })}
      />

      <Section
        title="Recent sales" items={[...biz.sales].reverse()} empty="No sales recorded yet." addLabel="+ record sale"
        fields={biz.products.length
          ? [{ key: 'productId', label: 'Product', default: biz.products[0].id, options: biz.products.map((p) => ({ value: p.id, label: `${p.name} (${p.stock})` })) }, { key: 'qty', label: 'Quantity', numeric: true, default: 1 }]
          : [{ key: 'qty', label: 'Quantity', numeric: true, default: 1 }]}
        onAdd={(v) => addSale(v.productId, v.qty)}
        onUpdate={(sale, v) => updateSale(sale, { qty: v.qty })}
        onDelete={removeSale}
        rowProps={(x) => ({ title: `${x.product} × ${x.qty}`, meta: fmtDate(x.date), amount: peso(x.total) })}
      />

      <Section
        title="Business expenses" items={[...biz.expenses].reverse()} empty="No expenses recorded yet."
        fields={[{ key: 'desc', label: 'Description', placeholder: 'e.g. Packaging' }, { key: 'amount', label: 'Amount (₱)', numeric: true }]}
        onAdd={addBizExpense} onUpdate={updateBizExpense} onDelete={removeBizExpense}
        rowProps={(e) => ({ title: e.desc, amount: peso(e.amount) })}
      />
    </View>
  );
}

const g = liveStyleSheet(() => StyleSheet.create({
  card: { backgroundColor: C.primary, borderRadius: R, padding: SPACE.lg },
  cardLabel: { color: C.onPrimaryMuted, fontSize: TYPE.xs },
  edit: { color: C.onPrimary, fontSize: TYPE.xs, textDecorationLine: 'underline', opacity: 0.9 },
  big: { color: C.onPrimary, fontSize: TYPE.display, fontWeight: '800', marginVertical: SPACE.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, borderRadius: R, paddingVertical: SPACE.lg, paddingHorizontal: SPACE.md, marginBottom: SPACE.sm },
  check: { width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: TYPE.sm, fontWeight: '600', color: C.ink },
  meta: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  amt: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  listMeta: { fontSize: TYPE.xs, color: C.muted, marginBottom: SPACE.sm },
  segRow: { flexDirection: 'row', gap: SPACE.sm, marginBottom: SPACE.lg },
  seg: { flex: 1, alignItems: 'center', paddingVertical: SPACE.sm, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, backgroundColor: C.card },
  segOn: { backgroundColor: C.primary, borderColor: C.primary },
  segText: { fontSize: TYPE.xs, fontWeight: '600', color: C.ink },
  segTextOn: { color: C.onPrimary },
  tripHead: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, marginBottom: SPACE.xs },
  tripName: { fontSize: TYPE.md, fontWeight: '700', color: C.ink, marginBottom: SPACE.xs },
  backLink: { color: C.primary, fontWeight: '600' },
}));
const bz = liveStyleSheet(() => StyleSheet.create({
  chip: { paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm, borderRadius: 99, borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  chipOn: { backgroundColor: C.primary, borderColor: C.primary },
  chipText: { fontSize: TYPE.xs, fontWeight: '600', color: C.ink },
}));
