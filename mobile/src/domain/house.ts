import { addMonths, formatMonth, monthOf, type Day } from './dates';
import { formatRupees } from './money';
import { settle, splitByWeight, type Balance, type Payment } from './settle';

export const CATEGORIES = ['rent', 'utilities', 'groceries', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];
export const CATEGORY_NAMES: Record<Category, string> = { rent: 'Rent', utilities: 'Bills', groceries: 'Groceries', other: 'Other' };

export const MOST_SHARES = 9;

/** Weight 2 pays twice as much as weight 1: a bigger room, or two people. Who has moved out stays for the old costs. */
export type Person = { id: number; name: string; weight: number; movedOut: boolean };

/** `weights` holds the people who share this cost, with their weight on that day. */
export type Expense = {
  id: number;
  category: Category;
  purpose: string;
  amount: number;
  paidBy: number;
  spentOn: Day;
  weights: { personId: number; weight: number }[];
  /** Comes from a fixed bill, so it must stay in its month. */
  fromBill: boolean;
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

/** `settled`: what this person has given to the others, below zero what they got. So open = paid - share + settled. */
export type PersonSum = Person & { paid: number; share: number; settled: number; open: number };

/** How the balance of each person comes about. All months count. */
export function personSums(people: Person[], expenses: Expense[], settlements: Settlement[]): PersonSum[] {
  const open = balances(people, expenses, settlements);
  const before = balances(people, expenses, []);
  return people.map((person, index) => {
    const paid = sumOf(expenses.filter((expense) => expense.paidBy === person.id));
    const [now, then] = [open[index]!.amount, before[index]!.amount];
    return { ...person, paid, share: paid - then, settled: now - then, open: now };
  });
}

/** Who shares a cost, and with which weight. Who shared it before keeps the weight of that day. */
export function weightsOf(people: Person[], sharedBy: number[], before: Expense['weights'] = []): Expense['weights'] {
  return people
    .filter((person) => sharedBy.includes(person.id))
    .map((person) => before.find(({ personId }) => personId === person.id) ?? { personId: person.id, weight: person.weight });
}

/** "Bilal Rs 500, Sana Rs 250": what a cost means for each. */
export function sharesText(people: Person[], amount: number, weights: Expense['weights']): string {
  const shares = splitByWeight(amount, weights.map(({ weight }) => weight));
  return weights.map(({ personId }, index) => `${nameOf(people, personId)} ${formatRupees(shares[index]!)}`).join(', ');
}

export function nameOf(people: Person[], id: number): string {
  return people.find((person) => person.id === id)?.name ?? '';
}

export function sumOf(items: { amount: number }[]): number {
  return items.reduce((sum, { amount }) => sum + amount, 0);
}

/** Who can pay and share something new. */
export function living(people: Person[]): Person[] {
  return people.filter((person) => !person.movedOut);
}

export function inMonth(expenses: Expense[], month: string): Expense[] {
  return expenses.filter((expense) => monthOf(expense.spentOn) === month);
}

/** The sums of `count` months up to this one, for one category or for all. */
export function lastMonths(expenses: Expense[], month: string, count: number, category: Category | null): { month: string; amount: number }[] {
  return Array.from({ length: count }, (_, index) => {
    const each = monthOf(addMonths(`${month}-01`, index - count + 1));
    return { month: each, amount: sumOf(inMonth(expenses, each).filter((expense) => !category || expense.category === category)) };
  });
}

/** What the months before the last one cost on average, or null. Months without any cost do not count. */
export function usualMonth(months: { amount: number }[]): number | null {
  const before = months.slice(0, -1).filter(({ amount }) => amount > 0);
  return before.length ? Math.round(sumOf(before) / before.length) : null;
}

/** What each person has laid out, the largest sum first. */
export function laidOut(people: Person[], expenses: Expense[]): { label: string; value: number }[] {
  return people
    .map((person) => ({ label: person.name, value: sumOf(expenses.filter((expense) => expense.paidBy === person.id)) }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
}

/** Finds costs by what they were for, or by who paid. */
export function findExpenses(expenses: Expense[], people: Person[], search: string): Expense[] {
  const words = search.trim().toLowerCase();
  const payers = people.filter((person) => person.name.toLowerCase().includes(words)).map((person) => person.id);
  return expenses.filter((expense) => expense.purpose.toLowerCase().includes(words) || payers.includes(expense.paidBy));
}

export function spentByCategory(expenses: Pick<Expense, 'category' | 'amount'>[]): Budget {
  const spent: Budget = { rent: 0, utilities: 0, groceries: 0, other: 0 };
  for (const { category, amount } of expenses) spent[category] += amount;
  return spent;
}

export function total(budget: Budget): number {
  return CATEGORIES.reduce((sum, category) => sum + budget[category], 0);
}

/** Says why somebody cannot be marked as moved out now, or null. */
export function moveOutProblem(person: Person, bills: FixedBill[]): string | null {
  const bill = bills.find((each) => each.paidBy === person.id);
  return bill ? `${person.name} pays ${bill.purpose} every month. Choose another person for this bill first.` : null;
}

export function nameProblem(name: string, others: Person[]): string | null {
  if (!name) return 'Please write a name.';
  return others.some((person) => person.name.toLowerCase() === name.toLowerCase()) ? `${name} is already in the house.` : null;
}

/** A friendly message to one person. */
export function askMessage(people: Person[], { from, to, amount }: Payment): string {
  return `Salam ${nameOf(people, from)}! For our house costs please send ${formatRupees(amount)} to ${nameOf(people, to)}. Thank you!`;
}

/** The month as a message for the house group. */
export function monthMessage(month: string, people: Person[], monthExpenses: Expense[], payments: Payment[]): string {
  const spent = spentByCategory(monthExpenses);
  const lines = CATEGORIES.filter((category) => spent[category] > 0).map(
    (category) => `- ${CATEGORY_NAMES[category]}: ${formatRupees(spent[category])}`,
  );
  const settling = payments.map(({ from, to, amount }) => `- ${nameOf(people, from)} pays ${nameOf(people, to)} ${formatRupees(amount)}`);
  return [
    `House costs in ${formatMonth(month)}: ${formatRupees(total(spent))}`,
    ...lines,
    ...(settling.length > 0 ? ['To settle now:', ...settling] : ['Everyone is even.']),
  ].join('\n');
}
