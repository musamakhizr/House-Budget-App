import { isOpen, settle, splitByWeight, type Balance } from '../settle';

const balances = (...amounts: number[]): Balance[] => amounts.map((amount, index) => ({ personId: index + 1, amount }));

test('splits by weight, in whole rupees that add up', () => {
  expect(splitByWeight(100, [1, 1, 1])).toEqual([34, 33, 33]);
  expect(splitByWeight(60000, [2, 1, 1])).toEqual([30000, 15000, 15000]);
  expect(splitByWeight(100, [1, 2])).toEqual([33, 67]);
  expect(splitByWeight(0, [1, 2])).toEqual([0, 0]);
  expect(splitByWeight(100, [])).toEqual([]);
});

test('no rupee is ever lost or invented', () => {
  for (let total = 1; total < 500; total += 7) {
    for (const weights of [[1, 1, 1], [3, 2, 2], [1, 5, 9, 4], [7]]) {
      const shares = splitByWeight(total, weights);
      const sum = weights.reduce((a, b) => a + b, 0);
      expect(shares.reduce((a, b) => a + b, 0)).toBe(total);
      shares.forEach((share, index) => expect(Math.abs(share - (total * weights[index]!) / sum)).toBeLessThan(1));
    }
  }
});

test('everyone is even without payments', () => {
  expect(settle([])).toEqual([]);
  expect(settle(balances(0, 0))).toEqual([]);
});

test('one payment for each pair that fits together', () => {
  expect(settle(balances(500, -500, 300, -300))).toEqual([
    { from: 2, to: 1, amount: 500 },
    { from: 4, to: 3, amount: 300 },
  ]);
});

test('knows whether a payment is still open', () => {
  const payment = { from: 2, to: 1, amount: 500 };
  expect(isOpen(payment, settle(balances(500, -500)))).toBe(true);
  expect(isOpen(payment, settle(balances(400, -400)))).toBe(false);
  expect(isOpen(payment, [])).toBe(false);
});

test('finds the fewest payments, and they make everyone even', () => {
  const open = balances(6, 5, -4, -4, -3); // 6+5 against 4+4+3: no smaller group is even
  const payments = settle(open);
  expect(payments).toHaveLength(4);
  const rest = new Map(open.map(({ personId, amount }) => [personId, amount]));
  for (const { from, to, amount } of payments) {
    rest.set(from, rest.get(from)! + amount);
    rest.set(to, rest.get(to)! - amount);
  }
  expect([...rest.values()]).toEqual([0, 0, 0, 0, 0]);
  expect(settle(balances(8, 3, -5, -3, -3))).toHaveLength(3); // 3 and 3 form their own group
});
