import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

export class AccountModel extends Model {
  static table = 'accounts';
  @field('name') name;
  @field('account_type') accountType;
  @field('balance') balance;
  @field('updated_at') updatedAt;
}

export class TransactionModel extends Model {
  static table = 'transactions';
  @field('account_id') accountId;
  @field('kind') kind;
  @field('amount') amount;
  @field('category') category;
  @field('description') description;
  @field('occurred_on') occurredOn;
  @field('updated_at') updatedAt;
}

export class BillModel extends Model {
  static table = 'bills';
  @field('name') name;
  @field('amount') amount;
  @field('due_date') dueDate;
  @field('frequency') frequency;
  @field('status') status;
  @field('updated_at') updatedAt;
}

export class GroceryListModel extends Model {
  static table = 'grocery_lists';
  @field('name') name;
  @field('budget') budget;
  @field('status') status;
  @field('total_spent') totalSpent;
  @field('txn_id') txnId;
  @field('completed_on') completedOn;
  @field('created_at') createdAt;
  @field('updated_at') updatedAt;
}

export class GroceryItemModel extends Model {
  static table = 'grocery_items';
  @field('list_id') listId;
  @field('name') name;
  @field('estimated_price') estimatedPrice;
  @field('quantity') quantity;
  @field('checked') checked;
  @field('updated_at') updatedAt;
}

export class PaymentHistoryModel extends Model {
  static table = 'payment_history';
  @field('kind') kind;
  @field('source_id') sourceId;
  @field('source_name') sourceName;
  @field('amount') amount;
  @field('paid_date') paidDate;
  @field('txn_id') txnId;
  @field('created_at') createdAt;
  @field('updated_at') updatedAt;
}
