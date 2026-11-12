import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import schema from './schema';
import { AccountModel, TransactionModel, BillModel, GroceryListModel, GroceryItemModel, PaymentHistoryModel } from './models';

const adapter = new SQLiteAdapter({
  schema,
  jsi: true, // requires Hermes (default in modern Expo) — falls back gracefully if unavailable
  onSetUpError: (error) => {
    console.error('[LifeLedger] Local database failed to open:', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [AccountModel, TransactionModel, BillModel, GroceryListModel, GroceryItemModel, PaymentHistoryModel],
});
