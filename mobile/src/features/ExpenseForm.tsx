import { useState } from 'react';
import { View } from 'react-native';

import type { ExpenseDraft, House } from '../data/houseRepository';
import { addDays, addMonths, monthOf, type Day } from '../domain/dates';
import { CATEGORY_NAMES, sharesText, weightsOf, type Category, type Expense } from '../domain/house';
import { parseAmount } from '../domain/number';
import { Button } from '../kit/components/Button';
import { DateField } from '../kit/components/Calendar';
import { Chips, MultiChips } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Text } from '../kit/components/Text';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useToday } from '../kit/useToday';
import { CATEGORY_OPTIONS } from './categories';
import { useFresh } from './useFresh';

type Props = {
  open: boolean;
  people: House['people'];
  /** The cost to change, or null for a new one. */
  expense: Expense | null;
  /** The day a new cost gets first. */
  day: Day;
  onClose: () => void;
  onSave: (draft: ExpenseDraft) => void;
  onRemove: (expense: Expense) => void;
};

export function ExpenseForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, people: everyone, expense: given, day, onClose, onSave, onRemove }: Props) {
  const { colors } = useTheme();
  const today = useToday();
  const [expense] = useState(given); // it stays while the sheet slides away
  const old = expense?.weights ?? [];
  // Who has moved out can be chosen only where they were part of the cost already.
  const people = everyone.filter((person) => !person.movedOut || expense?.paidBy === person.id || old.some(({ personId }) => personId === person.id));

  const [purpose, setPurpose] = useState(expense?.purpose ?? '');
  const [amountText, setAmountText] = useState(expense ? String(expense.amount) : '');
  const [category, setCategory] = useState<Category>(expense?.category ?? 'groceries');
  const [spentOn, setSpentOn] = useState(expense?.spentOn ?? day);
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? people[0]?.id ?? 0);
  const [sharedBy, setSharedBy] = useState(expense ? old.map(({ personId }) => personId) : people.map(({ id }) => id));
  const [tried, setTried] = useState(false);

  const amount = Math.round(parseAmount(amountText));
  const options = people.map(({ id, name }) => ({ value: id, label: name }));
  const firstDay = `${monthOf(spentOn)}-01`;

  function save() {
    if (!amount || !sharedBy.length) return setTried(true);
    onSave({ category, purpose: purpose.trim() || CATEGORY_NAMES[category], amount, paidBy, spentOn, sharedBy });
  }

  return (
    <Sheet open={open} title={expense ? 'Change the cost' : 'New cost'} onClose={onClose} footer={<Button label="Save the cost" onPress={save} />}>
      <Field label="Amount" prefix="Rs" placeholder="0" keyboardType="number-pad" value={amountText} onChangeText={setAmountText} error={tried && !amount ? 'Please write an amount.' : null} />
      <Field label="For what" placeholder={CATEGORY_NAMES[category]} maxLength={60} value={purpose} onChangeText={setPurpose} />
      <Chips label="Category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who paid?</Text>
        <Chips label="Who paid?" options={options} value={paidBy} onChange={setPaidBy} />
      </View>
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who shares it?</Text>
        <MultiChips label="Who shares it?" options={options} values={sharedBy} onChange={setSharedBy} />
        {tried && !sharedBy.length ? <Text variant="small" color={colors.bad} accessibilityRole="alert">Please choose who shares this cost.</Text> : null}
        {amount && sharedBy.length ? <Text testID="shares" variant="small" mute>{sharesText(people, amount, weightsOf(people, sharedBy, old))}</Text> : null}
      </View>
      <DateField
        label="Day"
        value={spentOn}
        today={today}
        min={expense?.fromBill ? firstDay : undefined}
        max={expense?.fromBill ? addDays(addMonths(firstDay, 1), -1) : undefined}
        onChange={setSpentOn}
      />
      {expense?.fromBill ? <Text variant="small" mute>This is a fixed bill, so it stays in its month.</Text> : null}
      {expense ? <Button kind="danger" label="Delete this cost" onPress={() => onRemove(expense)} /> : null}
    </Sheet>
  );
}
