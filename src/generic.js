// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { SPACE, TYPE } from './theme';
import { liveStyleSheet } from './theme';
import React, { useState } from 'react';
import { Alert, View, Text, StyleSheet } from 'react-native';
import { Row, Empty, FormSheet, Btn } from './ui';
import { C } from './theme';

export const sum = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0);
export const opts = (list, val, lab) => list.map((x) => ({ value: val(x), label: lab(x) }));

/**
 * A titled list with full CRUD:
 * - onAdd     → a real button opens a form sheet — Create
 * - items     → Read
 * - onUpdate  → long-press offers "Edit", opens the same form pre-filled — Update
 * - onDelete  → long-press offers "Delete" (with confirmation) — Delete
 * Any of onAdd/onUpdate/onDelete can be left out to omit that capability.
 */
export function Section({ title, items, fields, onAdd, onUpdate, onDelete, rowProps, empty = 'Nothing here yet.', addLabel = '+ add' }) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const confirmDelete = (it) =>
    Alert.alert('Delete this record?', 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => onDelete(it) },
    ]);

  const longPress = (it) => {
    const buttons = [];
    if (onUpdate) buttons.push({ text: 'Edit', onPress: () => setEditing(it) });
    if (onDelete) buttons.push({ text: 'Delete', style: 'destructive', onPress: () => confirmDelete(it) });
    if (!buttons.length) return;
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(title, undefined, buttons);
  };

  const editFields = editing ? fields.map((f) => ({ ...f, default: editing[f.key] ?? f.default })) : [];

  return (
    <>
      <View style={s.header}>
        <Text style={s.title}>{title}</Text>
        {onAdd && <Btn small label={addLabel} onPress={() => setOpen(true)} />}
      </View>
      {items.length
        ? items.map((it) => <Row key={it.id} onLongPress={(onUpdate || onDelete) ? () => longPress(it) : undefined} {...rowProps(it)} />)
        : <Empty text={empty} actionLabel={onAdd ? addLabel : undefined}
            onAction={onAdd ? () => setOpen(true) : undefined} />}
      {onAdd && (
        <FormSheet visible={open} title={`Add — ${title}`} fields={fields} onSubmit={onAdd} onClose={() => setOpen(false)} />
      )}
      {onUpdate && (
        <FormSheet
          visible={!!editing} title={`Edit — ${title}`} fields={editFields} submitLabel="Save changes"
          onSubmit={(v) => { onUpdate(editing, v); setEditing(null); }} onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACE.xl, marginBottom: SPACE.sm },
  title: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
}));
