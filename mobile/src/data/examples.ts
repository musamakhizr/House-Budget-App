import type { SQLiteDatabase } from 'expo-sqlite';

import { addDays, addMonths, monthOf, toDay } from '../domain/dates';
import { inMonth, whoPaysWhom } from '../domain/house';
import { addBillToMonth, addSettlement, loadHouse, saveExpense } from './houseRepository';

/** Months ago, electricity (Hamza paid), groceries (Sana paid), and one more cost. */
const EXAMPLES: [number, number, number, [string, number]][] = [
  [5, 21500, 27400, ['Fan repair', 2500]],
  [4, 24800, 25100, ['Paint for the kitchen', 6200]],
  [3, 22300, 29800, ['Light bulbs', 900]],
  [2, 16400, 26300, ['Water filter', 3800]],
  [1, 12900, 28200, ['Gas heater service', 2400]],
];

/**
 * Earlier months for people who look around first. Each of them is settled at its end, so only the month
 * of the first version is open. "Start" on the welcome pages removes them all.
 */
export async function addExamples(db: SQLiteDatabase, now: Date): Promise<void> {
  const today = toDay(now);
  const start = `${monthOf(today)}-01`;
  const { people, bills, expenses: current } = await loadHouse(db);
  const [bilal, sana, hamza] = people.map(({ id }) => id) as [number, number, number];
  const sharedBy = [bilal, sana, hamza];

  // The costs of this month spread over its first days, but never into the future.
  for (const [index, { id }] of current.entries()) {
    const day = addDays(start, index * 2);
    await db.runAsync('UPDATE expenses SET spent_on = ? WHERE id = ? AND fixed_bill_id IS NULL', day < today ? day : today, id);
  }

  for (const [ago, electricity, groceries, [purpose, amount]] of EXAMPLES) {
    const first = addMonths(start, -ago);
    for (const bill of bills) await addBillToMonth(db, bill, first);
    await saveExpense(db, { category: 'utilities', purpose: 'Electricity', amount: electricity, paidBy: hamza, spentOn: addDays(first, 8), sharedBy });
    await saveExpense(db, { category: 'groceries', purpose: 'Groceries', amount: groceries, paidBy: sana, spentOn: addDays(first, 14), sharedBy });
    await saveExpense(db, { category: 'other', purpose, amount, paidBy: hamza, spentOn: addDays(first, 19), sharedBy });
    const month = inMonth((await loadHouse(db)).expenses, monthOf(first));
    for (const payment of whoPaysWhom(people, month, [])) await addSettlement(db, { ...payment, paidOn: addDays(addMonths(first, 1), -1) });
  }
}
