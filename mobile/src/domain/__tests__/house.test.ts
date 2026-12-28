import {
  askMessage,
  balances,
  findExpenses,
  inMonth,
  laidOut,
  lastMonths,
  living,
  monthMessage,
  moveOutProblem,
  nameProblem,
  personSums,
  sharesText,
  spentByCategory,
  total,
  usualMonth,
  weightsOf,
  whoPaysWhom,
  type Expense,
  type Person,
} from '../house';

const people: Person[] = [
  { id: 1, name: 'Bilal', weight: 2, movedOut: false },
  { id: 2, name: 'Sana', weight: 1, movedOut: false },
  { id: 3, name: 'Hamza', weight: 1, movedOut: false },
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
  fromBill: false,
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

test('the sums of each person explain the balance', () => {
  const settlements = [{ id: 1, from: 2, to: 1, amount: 5000, paidOn: '2027-01-05' }];
  expect(personSums(people, [expense({}), expense({ amount: 400, paidBy: 2 })], settlements).map(({ paid, share, settled, open }) => [paid, share, settled, open])).toEqual([
    [60000, 30200, -5000, 24800],
    [400, 15100, 5000, -9700],
    [0, 15100, 0, -15100],
  ]);
});

test('a month has only its own costs', () => {
  const costs = [expense({}), expense({ spentOn: '2027-02-01' }), expense({ spentOn: '2027-01-31' })];
  expect(inMonth(costs, '2027-01')).toHaveLength(2);
});

test('the last months, also over the new year and for one category', () => {
  const costs = [expense({ spentOn: '2026-11-30', amount: 5 }), expense({ spentOn: '2027-01-02', amount: 7 }), expense({ spentOn: '2027-01-03', amount: 1, category: 'other' }), expense({ spentOn: '2027-02-01', amount: 9 })];
  expect(lastMonths(costs, '2027-01', 3, null)).toEqual([{ month: '2026-11', amount: 5 }, { month: '2026-12', amount: 0 }, { month: '2027-01', amount: 8 }]);
  expect(lastMonths(costs, '2027-01', 1, 'other')).toEqual([{ month: '2027-01', amount: 1 }]);
});

test('who has laid out money, the largest sum first', () => {
  expect(laidOut(people, [expense({ amount: 10 }), expense({ amount: 30, paidBy: 2 }), expense({ amount: 5 })])).toEqual([{ label: 'Sana', value: 30 }, { label: 'Bilal', value: 15 }]);
});

test('finds costs by purpose and by payer', () => {
  const costs = [expense({}), expense({ purpose: 'Taxi', paidBy: 2 })];
  expect(['TAX', 'sana', ' rent ', 'x', ''].map((words) => findExpenses(costs, people, words).length)).toEqual([1, 1, 1, 1, 2]);
});

test('who has moved out shares nothing new, but keeps the old balance', () => {
  const after = people.map((person) => (person.id === 3 ? { ...person, movedOut: true } : person));
  expect(living(after).map(({ name }) => name)).toEqual(['Bilal', 'Sana']);
  expect(whoPaysWhom(after, [expense({})], [])).toHaveLength(2);
});

test('nobody moves out while they pay a fixed bill', () => {
  const bill = { id: 1, category: 'utilities' as const, purpose: 'Internet', amount: 4000, paidBy: 2 };
  expect(moveOutProblem(people[1]!, [bill])).toBe('Sana pays Internet every month. Choose another person for this bill first.');
  expect(moveOutProblem(people[0]!, [bill])).toBeNull();
});

test('a name is there once', () => {
  expect(nameProblem('', people)).toBe('Please write a name.');
  expect(nameProblem('sana', people)).toBe('sana is already in the house.');
  expect(nameProblem('Ayesha', people)).toBeNull();
});

test('a message for one person', () => {
  expect(askMessage(people, { from: 2, to: 1, amount: 11675 })).toBe('Salam Sana! For our house costs please send Rs 11,675 to Bilal. Thank you!');
});

test('the usual month leaves out the last one and empty ones', () => {
  expect(usualMonth([{ amount: 0 }, { amount: 100 }, { amount: 201 }, { amount: 5 }])).toBe(151);
  expect(usualMonth([{ amount: 0 }, { amount: 5 }])).toBeNull();
});

test('who shares a cost: old weights stay, new people come with the weight of today', () => {
  const weights = weightsOf(people, [3, 1], [{ personId: 1, weight: 1 }]);
  expect(weights).toEqual([{ personId: 1, weight: 1 }, { personId: 3, weight: 1 }]);
  expect(sharesText(people, 901, weights)).toBe('Bilal Rs 451, Hamza Rs 450');
  expect(sharesText(people, 1000, weightsOf(people, [1, 2, 3]))).toBe('Bilal Rs 500, Sana Rs 250, Hamza Rs 250');
});
