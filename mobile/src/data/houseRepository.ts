import type { SQLiteDatabase } from 'expo-sqlite';

import type { Day } from '../domain/dates';
import { CATEGORIES, type Budget, type Category, type Expense, type FixedBill, type Person, type Settlement } from '../domain/house';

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
};

export async function loadHouse(db: SQLiteDatabase): Promise<House> {
  const people = await db.getAllAsync<Person & { inUse: number }>(
    `SELECT id, name, weight,
            EXISTS (SELECT 1 FROM expense_shares WHERE person_id = people.id)
            OR EXISTS (SELECT 1 FROM expenses WHERE paid_by = people.id)
            OR EXISTS (SELECT 1 FROM fixed_bills WHERE paid_by = people.id)
            OR EXISTS (SELECT 1 FROM settlements WHERE people.id IN (from_person, to_person)) AS inUse
     FROM people ORDER BY id`,
  );
  const expenses = await db.getAllAsync<Omit<Expense, 'weights'> & { billId: number | null }>(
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

  return {
    people: people.map((person) => ({ ...person, inUse: person.inUse === 1 })),
    expenses: expenses.map(({ billId: _, ...expense }) => ({ ...expense, weights: weights.get(expense.id) ?? [] })),
    settlements: await db.getAllAsync<Settlement>(
      'SELECT id, from_person AS "from", to_person AS "to", amount, paid_on AS paidOn FROM settlements ORDER BY id DESC',
    ),
    bills: await db.getAllAsync<FixedBill>('SELECT id, category, purpose, amount, paid_by AS paidBy FROM fixed_bills ORDER BY id'),
    addedBills: new Set(expenses.filter(({ billId }) => billId !== null).map(({ billId, spentOn }) => billKey(billId!, spentOn.slice(0, 7)))),
    budget: Object.fromEntries(
      CATEGORIES.map((category) => [category, budgetRows.find((row) => row.category === category)?.amount ?? 0]),
    ) as Budget,
  };
}

export function billKey(billId: number, month: string): string {
  return `${billId} ${month}`;
}

export type NewExpense = { category: Category; purpose: string; amount: number; paidBy: number; spentOn: Day; sharedBy: number[] };

/** The cost and its shares belong together: both are saved, or none. */
export async function addExpense(db: SQLiteDatabase, expense: NewExpense): Promise<void> {
  await db.withTransactionAsync(async () => {
    const { lastInsertRowId } = await db.runAsync(
      'INSERT INTO expenses (category, purpose, amount, paid_by, spent_on) VALUES (?, ?, ?, ?, ?)',
      expense.category,
      expense.purpose,
      expense.amount,
      expense.paidBy,
      expense.spentOn,
    );
    for (const personId of expense.sharedBy) {
      await db.runAsync(
        'INSERT INTO expense_shares (expense_id, person_id, weight) SELECT ?, id, weight FROM people WHERE id = ?',
        lastInsertRowId,
        personId,
      );
    }
  });
}

/** Adds a fixed bill as a cost for everyone. A second time in the same month does nothing. */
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
    await db.runAsync('INSERT INTO expense_shares (expense_id, person_id, weight) SELECT ?, id, weight FROM people', lastInsertRowId);
  });
}

export async function removeExpense(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM expenses WHERE id = ?', id);
}

export async function addBill(db: SQLiteDatabase, bill: Omit<FixedBill, 'id'>): Promise<void> {
  await db.runAsync(
    'INSERT INTO fixed_bills (category, purpose, amount, paid_by) VALUES (?, ?, ?, ?)',
    bill.category,
    bill.purpose,
    bill.amount,
    bill.paidBy,
  );
}

/** Months that already have this bill keep it. */
export async function removeBill(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM fixed_bills WHERE id = ?', id);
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

export async function saveBudget(db: SQLiteDatabase, category: Category, amount: number): Promise<void> {
  await db.runAsync('UPDATE budgets SET amount = ? WHERE category = ?', amount, category);
}

/** Returns false when somebody with this name already lives here. */
export async function addPerson(db: SQLiteDatabase, name: string): Promise<boolean> {
  const { changes } = await db.runAsync('INSERT OR IGNORE INTO people (name, weight) VALUES (?, 1)', name);
  return changes > 0;
}

export async function saveWeight(db: SQLiteDatabase, id: number, weight: number): Promise<void> {
  await db.runAsync('UPDATE people SET weight = ? WHERE id = ?', weight, id);
}

export async function removePerson(db: SQLiteDatabase, id: number): Promise<void> {
  await db.runAsync('DELETE FROM people WHERE id = ?', id);
}
