import type { House } from '../data/houseRepository';
import { formatDay } from '../domain/dates';
import { living, nameOf, type Expense } from '../domain/house';
import { formatRupees } from '../domain/money';
import { IconTile, ListRow } from '../kit/components/List';
import { CATEGORY_ICONS } from './categories';

export function ExpenseRow({ expense, people, onPress }: { expense: Expense; people: House['people']; onPress: () => void }) {
  const { weights } = expense;
  const forAll = living(people).every(({ id }) => weights.some(({ personId }) => personId === id));
  return (
    <ListRow
      testID="expense"
      leading={<IconTile icon={CATEGORY_ICONS[expense.category]} />}
      title={expense.purpose}
      detail={`${nameOf(people, expense.paidBy)} paid${forAll ? '' : `, for ${weights.map(({ personId }) => nameOf(people, personId)).join(', ')}`}\n${formatDay(expense.spentOn)}`}
      value={formatRupees(expense.amount)}
      arrow
      accessibilityLabel={`Change ${expense.purpose}, ${formatRupees(expense.amount)}, ${formatDay(expense.spentOn)}`}
      onPress={onPress}
    />
  );
}
