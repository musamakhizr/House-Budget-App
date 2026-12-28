import { formatMonth, type Day } from './dates';
import { formatRupees } from './money';
import { settle, splitByWeight, type Balance, type Payment } from './settle';

export const CATEGORIES = ['rent', 'utilities', 'groceries', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_NAMES: Record<Category, string> = { rent: 'Rent', utilities: 'Bills', groceries: 'Groceries', other: 'Other' };

/** Weight 2 pays twice as much as weight 1: a bigger room, or two people. */
export type Person = { id: number; name: string; weight: number };

/** `weights` holds the people who share this cost, with their weight on that day. */
export type Expense = {
  id: number;
  category: Category;
  purpose: string;
  amount: number;
  paidBy: number;
  spentOn: Day;
  weights: { personId: number; weight: number }[];
};

export type Settlement = { id: number; from: number; to: number; amount: number; paidOn: Day };

/** A cost that comes every month with the same amount. */
export type FixedBill = { id: number; category: Category; purpose: string; amount: number; paidBy: number };

export type Budget = Record<Category, number>;

/** What each person paid minus their share, over all months. Above zero: gets money back. They add up to zero. */
export function balances(people: Person[], expenses: Expense[], settlements: Settlement[]): Balance[] {
  const amounts = new Map(people.map((person) => [person.id, 0]));
  const add = (personId: number, amount: number) => amounts.set(personId, (amounts.get(personId) ?? 0) + amount);
  for (const expense of expenses) {
    add(expense.paidBy, expense.amount);
    const shares = splitByWeight(expense.amount, expense.weights.map(({ weight }) => weight));
    expense.weights.forEach(({ personId }, index) => add(personId, -shares[index]!));
  }
  for (const { from, to, amount } of settlements) {
    add(from, amount);
    add(to, -amount);
  }
  return [...amounts].map(([personId, amount]) => ({ personId, amount }));
}

export function whoPaysWhom(people: Person[], expenses: Expense[], settlements: Settlement[]): Payment[] {
  return settle(balances(people, expenses, settlements));
}

export function spentByCategory(expenses: Pick<Expense, 'category' | 'amount'>[]): Budget {
  const spent: Budget = { rent: 0, utilities: 0, groceries: 0, other: 0 };
  for (const { category, amount } of expenses) spent[category] += amount;
  return spent;
}

export function total(budget: Budget): number {
  return CATEGORIES.reduce((sum, category) => sum + budget[category], 0);
}

/** The month as a message for the house group. */
export function monthMessage(month: string, people: Person[], monthExpenses: Expense[], payments: Payment[]): string {
  const name = (id: number) => people.find((person) => person.id === id)?.name ?? '';
  const spent = spentByCategory(monthExpenses);
  const lines = CATEGORIES.filter((category) => spent[category] > 0).map(
    (category) => `- ${CATEGORY_NAMES[category]}: ${formatRupees(spent[category])}`,
  );
  const settling = payments.map(({ from, to, amount }) => `- ${name(from)} pays ${name(to)} ${formatRupees(amount)}`);
  return [
    `House costs in ${formatMonth(month)}: ${formatRupees(total(spent))}`,
    ...lines,
    ...(settling.length > 0 ? ['To settle now:', ...settling] : ['Everyone is even.']),
  ].join('\n');
}
