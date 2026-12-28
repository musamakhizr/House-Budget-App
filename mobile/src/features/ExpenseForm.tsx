import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { NewExpense } from '../data/houseRepository';
import { formatDay, type Day } from '../domain/dates';
import { CATEGORIES, CATEGORY_NAMES, type Category, type Person } from '../domain/house';
import { parseAmount } from '../domain/number';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Choice } from '../ui/Choice';
import { Field } from '../ui/Field';
import { Text } from '../ui/Text';
import { PeoplePicker } from './PeoplePicker';

export const CATEGORY_OPTIONS = CATEGORIES.map((value) => ({ value, label: CATEGORY_NAMES[value] }));

type Props = { people: Person[]; spentOn: Day; onAdd: (expense: NewExpense) => void };

export function ExpenseForm({ people, spentOn, onAdd }: Props) {
  const [purpose, setPurpose] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<Category>('groceries');
  const [chosenPayer, setChosenPayer] = useState<number | null>(null);
  /** People who do not share this cost. So somebody who moves in is part of the next cost at once. */
  const [without, setWithout] = useState<number[]>([]);
  const [hint, setHint] = useState<string | null>(null);

  const payer = people.find((person) => person.id === chosenPayer) ?? people[0];
  const sharedBy = people.filter((person) => !without.includes(person.id)).map((person) => person.id);

  function add() {
    const amount = Math.round(parseAmount(amountText));
    if (!payer) return setHint('Please add the people of the house first.');
    if (!amount) return setHint('Please write an amount.');
    if (sharedBy.length === 0) return setHint('Please choose who shares this cost.');
    onAdd({ category, purpose: purpose.trim() || CATEGORY_NAMES[category], amount, paidBy: payer.id, spentOn, sharedBy });
    setPurpose('');
    setAmountText('');
    setWithout([]);
    setHint(null);
  }

  return (
    <Card style={{ gap: 10 }}>
      <Text variant="heading">Add a cost</Text>
      <View style={styles.row}>
        <Field label="For what" placeholder="For what?" value={purpose} onChangeText={setPurpose} style={{ flex: 1 }} />
        <Field label="Amount in rupees" placeholder="Rs" keyboardType="number-pad" value={amountText} onChangeText={setAmountText} style={{ width: 104 }} />
      </View>
      <Choice label="Category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <Text variant="small">Paid by</Text>
      <Choice label="Paid by" options={people.map(({ id, name }) => ({ value: id, label: name }))} value={payer?.id ?? null} onChange={setChosenPayer} />
      <Text variant="small">Shared by</Text>
      <PeoplePicker people={people} without={without} onChange={setWithout} />
      {hint ? <Text variant="small" accessibilityRole="alert">{hint}</Text> : null}
      <Button label="Add this cost" onPress={add} />
      <Text variant="small">Goes to {formatDay(spentOn)}.</Text>
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: 8 } });
