import { formatRupees, shortAmount } from '../money';

test.each([
  [0, 'Rs 0'],
  [800, 'Rs 800'],
  [17550, 'Rs 17,550'],
  [1234567.5, 'Rs 1,234,568'],
  [-800, '-Rs 800'],
  [-0.2, 'Rs 0'],
])('formatRupees(%d) is %s', (amount, expected) => {
  expect(formatRupees(amount)).toBe(expected);
});

test.each([
  [0, '0'],
  [850, '850'],
  [9200, '9.2k'],
  [9960, '10k'],
  [83500, '84k'],
  [999400, '999k'],
  [1250000, '1.3M'],
])('shortAmount(%d) is %s', (amount, expected) => {
  expect(shortAmount(amount)).toBe(expected);
});
