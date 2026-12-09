import { translate } from '../../language';
import React, { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useV2Theme } from '../design/ThemeProvider';
import { Button } from './Button';
import { FormField } from './Forms';
import { ComboBox } from './Sheet';

function textValue(value) {
  return String(value ?? '').trim().toLowerCase();
}

function readValue(item, field, key) {
  return typeof field === 'function' ? field(item, key) : item?.[field];
}

export function applyListControls(items, {
  query = '',
  searchFields = [],
  filters = {},
  sortKey,
  sortDirection = 'asc',
  getSortValue = (item, key) => item?.[key],
} = {}) {
  const needle = textValue(query);
  const matching = items.filter(item => {
    const matchesQuery = !needle || searchFields.some(field => textValue(readValue(item, field)).includes(needle));
    const matchesFilters = Object.entries(filters).every(([key, value]) =>
      value === undefined || value === null || value === '' || value === 'all' || item?.[key] === value
    );
    return matchesQuery && matchesFilters;
  });
  if (!sortKey) return matching;
  const direction = sortDirection === 'desc' ? -1 : 1;
  return [...matching].sort((left, right) => {
    const a = getSortValue(left, sortKey);
    const b = getSortValue(right, sortKey);
    const aNumber = Number(a);
    const bNumber = Number(b);
    if (a !== '' && b !== '' && Number.isFinite(aNumber) && Number.isFinite(bNumber)) {
      return (aNumber - bNumber) * direction;
    }
    return String(a ?? '').localeCompare(String(b ?? ''), undefined, {
      numeric: true,
      sensitivity: 'base',
    }) * direction;
  });
}

export function useListControls({
  items = [],
  searchFields = [],
  getSortValue,
  initialQuery = '',
  initialFilters = {},
  initialSortKey,
  initialSortDirection = 'asc',
} = {}) {
  const [query, setQuery] = useState(initialQuery);
  const [filters, setFilters] = useState(initialFilters);
  const [sortKey, setSortKey] = useState(initialSortKey);
  const [sortDirection, setSortDirection] = useState(initialSortDirection);
  const results = useMemo(() => applyListControls(items, {
    query,
    searchFields,
    filters,
    sortKey,
    sortDirection,
    getSortValue,
  }), [items, query, searchFields, filters, sortKey, sortDirection, getSortValue]);

  const setFilter = (key, value) => setFilters(previous => ({ ...previous, [key]: value }));
  const clear = () => {
    setQuery('');
    setFilters({});
    setSortKey(initialSortKey);
    setSortDirection(initialSortDirection);
  };

  return {
    query,
    setQuery,
    filters,
    setFilter,
    sortKey,
    setSortKey,
    sortDirection,
    setSortDirection,
    results,
    clear,
  };
}

export function ListToolbar({
  query = '',
  onQueryChange,
  queryLabel = 'Search records',
  placeholder = 'Search records',
  filters = [],
  sortOptions = [],
  sortValue = '',
  onSortChange,
  sortDirection = 'asc',
  onSortDirectionChange,
  onClear,
}) {
  const { colors, spacing, typography, radii, sizing } = useV2Theme();
  const hasControls = filters.length > 0 || sortOptions.length > 0 || onSortDirectionChange;
  return (
    <View style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      <FormField
        label={queryLabel}
        value={query}
        onChangeText={onQueryChange}
        placeholder={placeholder}
        accessibilityLabel={queryLabel}
      />
      {hasControls ? (
        <View style={{ gap: spacing.sm }}>
          {filters.map(filter => (
            <ComboBox
              key={filter.key}
              label={filter.label}
              value={filter.value}
              options={filter.options}
              onChange={filter.onChange}
              placeholder={filter.placeholder || translate("All")}
            />
          ))}
          {sortOptions.length ? (
            <ComboBox
              label={translate("Sort by")}
              value={sortValue}
              options={sortOptions}
              onChange={onSortChange}
              placeholder={translate("Choose sort order")}
            />
          ) : null}
          {onSortDirectionChange ? (
            <Pressable
              onPress={() => onSortDirectionChange(sortDirection === 'asc' ? 'desc' : 'asc')}
              accessibilityRole="button"
              accessibilityLabel={`Sort direction: ${sortDirection === 'asc' ? 'ascending' : 'descending'}`}
              style={{
                minHeight: sizing.mobileTouchTarget,
                borderRadius: radii.md,
                backgroundColor: colors.secondaryButton,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: spacing.lg,
              }}
            >
              <Text style={[typography.button, { color: colors.secondaryButtonText }]}>
                {sortDirection === 'asc' ? translate("Ascending") : translate("Descending")}
              </Text>
            </Pressable>
          ) : null}
          {onClear ? <Button title={translate("Clear filters")} variant="ghost" onPress={onClear} /> : null}
        </View>
      ) : null}
    </View>
  );
}

export function ResultsSummary({ shown, total, label = 'records' }) {
  const { colors, typography, spacing } = useV2Theme();
  return (
    <Text
      accessibilityLiveRegion="polite"
      style={[typography.caption, { color: colors.textSecondary, marginBottom: spacing.sm }]}
    >
      {shown} of {total} {label} shown
    </Text>
  );
}
