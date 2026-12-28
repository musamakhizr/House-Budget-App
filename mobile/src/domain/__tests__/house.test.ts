import { balances, monthMessage, spentByCategory, total, whoPaysWhom, type Expense, type Person } from '../house';

const people: Person[] = [
  { id: 1, name: 'Bilal', weight: 2 },
  { id: 2, name: 'Sana', weight: 1 },
  { id: 3, name: 'Hamza', weight: 1 },
];
const everyone = people.map(({ id, weight }) => ({ personId: id, weight }));
const expense = (change: Partial<Expense>): Expense => ({
  id: 1,
  category: 'rent',
  purpose: 'Rent',
  amount: 60000,
  paidBy: 1,
  spentOn: '2027-01-01',
  weights: everyone,
  ...change,
});

test('a bigger room pays a bigger part', () => {
  expect(balances(people, [expense({})], [])).toEqual([
    { personId: 1, amount: 30000 },
    { personId: 2, amount: -15000 },
    { personId: 3, amount: -15000 },
  ]);
});

test('a cost can belong to only some people', () => {
  const taxi = expense({ amount: 900, paidBy: 2, weights: [{ personId: 2, weight: 1 }, { personId: 3, weight: 1 }] });
  expect(whoPaysWhom(people, [taxi], [])).toEqual([{ from: 3, to: 2, amount: 450 }]);
});

test('someone can pay for others without a share', () => {
  const gift = expense({ amount: 500, paidBy: 1, weights: [{ personId: 3, weight: 1 }] });
  expect(whoPaysWhom(people, [gift], [])).toEqual([{ from: 3, to: 1, amount: 500 }]);
});

test('a payment between people makes them even', () => {
  const settlements = [{ id: 1, from: 2, to: 1, amount: 15000, paidOn: '2027-01-05' }];
  expect(whoPaysWhom(people, [expense({})], settlements)).toEqual([{ from: 3, to: 1, amount: 15000 }]);
});

test('an old cost keeps the weights of its day', () => {
  const changed = people.map((person) => ({ ...person, weight: 1 }));
  expect(balances(changed, [expense({})], [])[0]).toEqual({ personId: 1, amount: 30000 });
});

test('balances always add up to zero', () => {
  const costs = [expense({ amount: 10001 }), expense({ amount: 77, paidBy: 2 }), expense({ amount: 1, paidBy: 3 })];
  expect(balances(people, costs, []).reduce((sum, { amount }) => sum + amount, 0)).toBe(0);
});

test('sums by category', () => {
  const spent = spentByCategory([expense({}), expense({ category: 'groceries', amount: 500 }), expense({ category: 'groceries', amount: 250 })]);
  expect(spent).toEqual({ rent: 60000, utilities: 0, groceries: 750, other: 0 });
  expect(total(spent)).toBe(60750);
});

test('the message has the month, the sums and who pays whom', () => {
  const costs = [expense({})];
  expect(monthMessage('2027-01', people, costs, whoPaysWhom(people, costs, []))).toBe(
    ['House costs in January 2027: Rs 60,000', '- Rent: Rs 60,000', 'To settle now:', '- Sana pays Bilal Rs 15,000', '- Hamza pays Bilal Rs 15,000'].join('\n'),
  );
  expect(monthMessage('2027-01', people, [], [])).toContain('Everyone is even.');
});
