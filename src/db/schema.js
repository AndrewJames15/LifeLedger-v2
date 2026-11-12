import { appSchema, tableSchema } from '@nozbe/watermelondb';

// This mirrors a subset of lifeledger_schema.sql — only the tables that
// need to work fully offline. Every other module (businesses, budgets,
// subscriptions, debts, household, checklists, apartment, goals, settings)
// still lives in-memory in the Zustand store for now; see README "Sync scope".
// Bumped to 2 when grocery_lists gained `status`/`created_at`, and to 3 for
// the new payment_history table (real bill/debt payment history, linked to
// an actual transaction). No WatermelonDB migration is defined for either
// change (and v4: finished grocery trips store their actual total + the linked
// expense), so all of them require a fresh local database — uninstall and reinstall
// the app (or clear its storage) rather than upgrading in place.
export default appSchema({
  version: 4,
  tables: [
    tableSchema({
      name: 'accounts',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'account_type', type: 'string' },
        { name: 'balance', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'transactions',
      columns: [
        { name: 'account_id', type: 'string', isIndexed: true },
        { name: 'kind', type: 'string' }, // 'income' | 'expense'
        { name: 'amount', type: 'number' },
        { name: 'category', type: 'string', isOptional: true },
        { name: 'description', type: 'string', isOptional: true },
        { name: 'occurred_on', type: 'string' }, // 'YYYY-MM-DD'
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'bills',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'amount', type: 'number' },
        { name: 'due_date', type: 'string' },
        { name: 'frequency', type: 'string' },
        { name: 'status', type: 'string' }, // 'unpaid' | 'overdue' | 'paid'
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'grocery_lists',
      columns: [
        { name: 'name', type: 'string' },
        { name: 'budget', type: 'number' },
        { name: 'status', type: 'string' }, // 'active' | 'completed' — exactly one list is 'active' at a time
        { name: 'total_spent', type: 'number' }, // the ACTUAL total recorded when the trip was finished (0 until then)
        { name: 'txn_id', type: 'string', isOptional: true }, // the expense transaction that finishing the trip created
        { name: 'completed_on', type: 'string', isOptional: true }, // 'YYYY-MM-DD', set when the trip is finished
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'grocery_items',
      columns: [
        { name: 'list_id', type: 'string', isIndexed: true },
        { name: 'name', type: 'string' },
        { name: 'estimated_price', type: 'number' },
        { name: 'quantity', type: 'number' },
        { name: 'checked', type: 'boolean' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
    tableSchema({
      name: 'payment_history',
      columns: [
        { name: 'kind', type: 'string' }, // 'bill' | 'debt'
        { name: 'source_id', type: 'string', isIndexed: true }, // the bill/debt this was for (may go stale if that record is later deleted)
        { name: 'source_name', type: 'string' }, // snapshotted at payment time, so history reads fine even if the source is deleted/renamed later
        { name: 'amount', type: 'number' },
        { name: 'paid_date', type: 'string' }, // 'YYYY-MM-DD'
        { name: 'txn_id', type: 'string', isOptional: true }, // the linked transaction, for undo and for cross-reference in Money
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ],
    }),
  ],
});
