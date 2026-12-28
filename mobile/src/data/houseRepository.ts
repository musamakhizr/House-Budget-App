import type { SQLiteDatabase } from 'expo-sqlite';

import type { Day } from '../domain/dates';
import { CATEGORIES, whoPaysWhom, type Budget, type Category, type Expense, type FixedBill, type Person, type Settlement } from '../domain/house';
import { isOpen, type Payment } from '../domain/settle';

/** `inUse`: this person is part of a cost, so the database does not let them go. */
export type HousePerson = Person & { inUse: boolean };

export type House = {
  people: HousePerson[];
  expenses: Expense[];
  settlements: Settlement[];
  bills: FixedBill[];
  /** The fixed bills that were added in each month, such as "3 2027-01". */
  addedBills: Set<string>;
  budget: Budget;
  onlyExamples: boolean;
};

export async function loadHouse(db: SQLiteDatabase): Promise<House> {
  const people = await db.getAllAsync<Omit<Person, 'movedOut'> & { movedOut: number; inUse: number }>(
    `SELECT id, name, weight, moved_out AS movedOut,
            EXISTS (SELECT 1 FROM expense_shares WHERE person_id = people.id)
            OR EXISTS (SELECT 1 FROM expenses WHERE paid_by = people.id)
            OR EXISTS (SELECT 1 FROM fixed_bills WHERE paid_by = people.id)
            OR EXISTS (SELECT 1 FROM settlements WHERE people.id IN (from_person, to_person)) AS inUse
     FROM people ORDER BY id`,
  );
  const expenses = await db.getAllAsync<Omit<Expense, 'weights' | 'fromBill'> & { billId: number | null }>(
    `SELECT id, category, purpose, amount, paid_by AS paidBy, spent_on AS spentOn, fixed_bill_id AS billId
     FROM expenses ORDER BY spent_on DESC, id DESC`,
  );
  const shares = await db.getAllAsync<{ expenseId: number; personId: number; weight: number }>(
    'SELECT expense_id AS expenseId, person_id AS personId, weight FROM expense_shares ORDER BY person_id',
  );
  const weights = new Map<number, Expense['weights']>();
  for (const { expenseId, personId, weight } of shares) {
    weights.set(expenseId, [...(weights.get(expenseId) ?? []), { personId, weight }]);
  }
  const budgetRows = await db.getAllAsync<{ category: Category; amount: number }>('SELECT category, amount FROM budgets');
  const welcome = await db.getFirstAsync<{ examples: number }>('SELECT examples FROM welcome');

  return {
    people: people.map((person) => ({ ...person, movedOut: person.movedOut === 1, inUse: person.inUse === 1 })),
    expenses: expenses.map(({ billId, ...expense }) => ({ ...expense, weights: weights.get(expense.id) ?? [], fromBill: billId !== null })),
    settlements: await db.getAllAsync<Settlement>(
      'SELECT id, from_person AS "from", to_person AS "to", amount, paid_on AS paidOn FROM settlements ORDER BY paid_on DESC, id DESC',
    ),
    bills: await db.getAllAsync<FixedBill>('SELECT id, category, purpose, amount, paid_by AS paidBy FROM fixed_bills ORDER BY id'),
    addedBills: new Set(expenses.filter(({ billId }) => billId !== null).map(({ billId, spentOn }) => billKey(billId!, spentOn.slice(0, 7)))),
    budget: Object.fromEntries(
      CATEGORIES.map((category) => [category, budgetRows.find((row) => row.category === category)?.amount ?? 0]),
    ) as Budget,
    onlyExamples: welcome?.examples === 1,
  };
}

export function billKey(billId: number, month: string): string {
  return `${billId} ${month}`;
}

export type ExpenseDraft = { category: Category; purpose: string; amount: number; paidBy: number; spentOn: Day; sharedBy: number[] };

/**
 * Saves a new cost, or changes the one with this id. The cost and its shares belong together: all are saved, or none.
 * Who shared it before keeps the weight of that day. Who is new gets the weight of today.
 */
export async function saveExpense(db: SQLiteDatabase, draft: ExpenseDraft, id?: number): Promise<void> {
  await db.withTransactionAsync(async () => {
    const values = [draft.category, draft.purpose, draft.amount, draft.paidBy, draft.spentOn];
    let expenseId = id;
    if (expenseId === undefined) {
      expenseId = (await db.runAsync('INSERT INTO expenses (category, purpose, amount, paid_by, spent_on) VALUES (?, ?, ?, ?, ?)', ...values)).lastInsertRowId;
    } else {
      await db.runAsync('UPDATE expenses SET category = ?, purpose = ?, amount = ?, paid_by = ?, spent_on = ? WHERE id = ?', ...values, expenseId);
      const places = draft.sharedBy.map(() => '?').join(', ');
      await db.runAsync(`DELETE FROM expense_shares WHERE expense_id = ? AND person_id NOT IN (${places})`, expenseId, ...draft.sharedBy);
    }
    for (const personId of draft.sharedBy) {
      await db.runAsync('INSERT OR IGNORE INTO expense_shares (expense_id, person_id, weight) SELECT ?, id, weight FROM people WHERE id = ?', expenseId, personId);
    }
  });
}

/** Puts back a cost that was deleted, with the same shares, and as the same bill of its month. */
export async function restoreExpense(db: SQLiteDatabase, expense: Expense, billId: number | null): Promise<void> {
  await db.withTransactionAsync(async () => {
    const { lastInsertRowId } = await db.runAsync(
      'INSERT INTO expenses (category, purpose, amount, paid_by, spent_on, fixed_bill_id) VALUES (?, ?, ?, ?, ?, ?)',
      expense.category,
      expense.purpose,
      expense.amount,
      expense.paidBy,
      expense.spentOn,
      billId,
    );
    for (const { personId, weight } of expense.weights) {
      await db.runAsync('INSERT INTO expense_shares (expense_id, person_id, weight) VALUES (?, ?, ?)', lastInsertRowId, personId, weight);
    }
  });
}

/** Gives the fixed bill it came from, for restoring it. */
export async function removeExpense(db: SQLiteDatabase, id: number): Promise<number | null> {
  const row = await db.getFirstAsync<{ billId: number | null }>('SELECT fixed_bill_id AS billId FROM expenses WHERE id = ?', id);
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
  return row?.billId ?? null;
}

/** Adds a fixed bill as a cost for everyone who lives here. A second time in the same month does nothing. */
export async function addBillToMonth(db: SQLiteDatabase, bill: FixedBill, spentOn: Day): Promise<void> {
  await db.withTransactionAsync(async () => {
    const { changes, lastInsertRowId } = await db.runAsync(
      'INSERT OR IGNORE INTO expenses (category, purpose, amount, paid_by, spent_on, fixed_bill_id) VALUES (?, ?, ?, ?, ?, ?)',
      bill.category,
      bill.purpose,
      bill.amount,
      bill.paidBy,
      spentOn,
      bill.id,
    );
    if (changes === 0) return;
    await db.runAsync('INSERT INTO expense_shares (expense_id, person_id, weight) SELECT ?, id, weight FROM people WHERE moved_out = 0', lastInsertRowId);
  });
}

/** Saves a new bill, or changes the one with this id. Months that have it already stay as they are. */
export async function saveBill(db: SQLiteDatabase, bill: Omit<FixedBill, 'id'>, id?: number): Promise<void> {
  const values = [bill.category, bill.purpose, bill.amount, bill.paidBy];
  if (id === undefined) await db.runAsync('INSERT INTO fixed_bills (category, purpose, amount, paid_by) VALUES (?, ?, ?, ?)', ...values);
  else await db.runAsync('UPDATE fixed_bills SET category = ?, purpose = ?, amount = ?, paid_by = ? WHERE id = ?', ...values, id);
}

/** Months that already have this bill keep it. */
export async function removeBill(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM fixed_bills WHERE id = ?', id);
}

/** Writes down that money has changed hands. A second fast tap finds nothing open and does nothing. */
export async function pay(db: SQLiteDatabase, payment: Payment, paidOn: Day): Promise<void> {
  const { people, expenses, settlements } = await loadHouse(db);
  if (isOpen(payment, whoPaysWhom(people, expenses, settlements))) await addSettlement(db, { ...payment, paidOn });
}

export async function addSettlement(db: SQLiteDatabase, settlement: Omit<Settlement, 'id'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO settlements (from_person, to_person, amount, paid_on) VALUES (?, ?, ?, ?)',
    settlement.from,
    settlement.to,
    settlement.amount,
    settlement.paidOn,
  );
}

export async function removeSettlement(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM settlements WHERE id = ?', id);
}

export async function saveBudget(db: SQLiteDatabase, budget: Budget): Promise<void> {
  await db.withTransactionAsync(async () => {
    for (const category of CATEGORIES) await db.runAsync('INSERT OR REPLACE INTO budgets (category, amount) VALUES (?, ?)', category, budget[category]);
  });
}

/** Saves a new person, or changes the one with this id. The database allows each name once. */
export async function savePerson(db: SQLiteDatabase, person: Omit<Person, 'id'>, id?: number): Promise<void> {
  const values = [person.name, person.weight, person.movedOut ? 1 : 0];
  if (id === undefined) await db.runAsync('INSERT INTO people (name, weight, moved_out) VALUES (?, ?, ?)', ...values);
  else await db.runAsync('UPDATE people SET name = ?, weight = ?, moved_out = ? WHERE id = ?', ...values, id);
}

/** Works only for somebody who is part of nothing. The database refuses the others. */
export async function removePerson(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE id = ?', id);
}
