export type Balance = { personId: number; amount: number };
export type Payment = { from: number; to: number; amount: number };

/** Is this payment still open? A second fast tap on "Paid" comes when it is not. */
export function isOpen(payment: Payment, payments: Payment[]): boolean {
  return payments.some(({ from, to, amount }) => from === payment.from && to === payment.to && amount === payment.amount);
}

/** Above this many people with an open balance, finding the fewest payments takes too long. */
const MOST_PEOPLE_FOR_EXACT_ANSWER = 14;

/**
 * Splits `total` by weight into whole rupees that add up to `total`.
 * The rupees that are left after rounding down go to those who lost most by it.
 */
export function splitByWeight(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const parts = weights.map((weight, index) => {
    const exact = (total * weight) / sum;
    return { index, share: Math.floor(exact), lost: exact - Math.floor(exact) };
  });
  const missing = total - parts.reduce((a, part) => a + part.share, 0);
  const byLoss = [...parts].sort((a, b) => b.lost - a.lost || a.index - b.index);
  for (const part of byLoss.slice(0, missing)) part.share += 1;
  return parts.map((part) => part.share);
}

/** Who pays whom, with as few payments as possible. The largest payment comes first. */
export function settle(balances: Balance[]): Payment[] {
  const open = balances.filter((balance) => balance.amount !== 0);
  if (open.length === 0) return [];
  const groups = open.length <= MOST_PEOPLE_FOR_EXACT_ANSWER ? splitIntoZeroGroups(open) : [open];
  return groups.flatMap(settleGroup).sort((a, b) => b.amount - a.amount);
}

/**
 * Splits people into as many groups as possible whose balances add up to zero.
 * A group of n people can settle with n - 1 payments, so more groups means fewer payments.
 *
 * Every set of people is a number with one bit for each person. `most[set]` is the best count of
 * zero groups when people leave the set one at a time.
 */
function splitIntoZeroGroups(open: Balance[]): Balance[][] {
  const everyone = (1 << open.length) - 1;
  const sum = new Array<number>(everyone + 1).fill(0);
  const most = new Array<number>(everyone + 1).fill(0);
  const lastToLeave = new Array<number>(everyone + 1).fill(0);

  for (let set = 1; set <= everyone; set++) {
    let best = -1;
    for (let person = 0; person < open.length; person++) {
      if (!(set & (1 << person))) continue;
      const without = set & ~(1 << person);
      sum[set] = sum[without]! + open[person]!.amount;
      if (most[without]! > best) {
        best = most[without]!;
        lastToLeave[set] = person;
      }
    }
    most[set] = best + (sum[set] === 0 ? 1 : 0);
  }

  // Walk back from everyone. Each time the rest adds up to zero, a group is complete.
  const groups: Balance[][] = [];
  let group: Balance[] = [];
  for (let set = everyone; set !== 0; ) {
    const person = lastToLeave[set]!;
    group.push(open[person]!);
    set &= ~(1 << person);
    if (sum[set] === 0) {
      groups.push(group);
      group = [];
    }
  }
  return groups;
}

/** The person who owes most pays the person who is owed most, until everyone is even. */
function settleGroup(group: Balance[]): Payment[] {
  const open = group.map((balance) => ({ ...balance }));
  const payments: Payment[] = [];
  for (;;) {
    open.sort((a, b) => a.amount - b.amount);
    const debtor = open[0]!;
    const receiver = open[open.length - 1]!;
    const amount = Math.min(-debtor.amount, receiver.amount);
    if (amount <= 0) return payments;
    debtor.amount += amount;
    receiver.amount -= amount;
    payments.push({ from: debtor.personId, to: receiver.personId, amount });
  }
}
