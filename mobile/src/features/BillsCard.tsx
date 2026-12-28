import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatMonth } from '../domain/dates';
import type { Category, FixedBill, Person } from '../domain/house';
import { formatRupees } from '../domain/money';
import { parseAmount } from '../domain/number';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Choice } from '../ui/Choice';
import { Field } from '../ui/Field';
import { Text } from '../ui/Text';
import { CATEGORY_OPTIONS } from './ExpenseForm';

type Props = {
  people: Person[];
  bills: FixedBill[];
  month: string;
  isAdded: (bill: FixedBill) => boolean;
  onAddToMonth: (bills: FixedBill[]) => void;
  onAdd: (bill: Omit<FixedBill, 'id'>) => void;
  onRemove: (id: number) => void;
};

export function BillsCard({ people, bills, month, isAdded, onAddToMonth, onAdd, onRemove }: Props) {
  const [showsForm, setShowsForm] = useState(false);
  const [purpose, setPurpose] = useState('');
  const [amountText, setAmountText] = useState('');
  const [category, setCategory] = useState<Category>('utilities');
  const [chosenPayer, setChosenPayer] = useState<number | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const payer = people.find((person) => person.id === chosenPayer) ?? people[0];
  const missing = bills.filter((bill) => !isAdded(bill));
  const nameOf = (id: number) => people.find((person) => person.id === id)?.name ?? '';

  function add() {
    const amount = Math.round(parseAmount(amountText));
    if (!purpose.trim() || !amount || !payer) return setHint('Please write a name and an amount.');
    onAdd({ category, purpose: purpose.trim(), amount, paidBy: payer.id });
    setPurpose('');
    setAmountText('');
    setHint(null);
    setShowsForm(false);
  }

  return (
    <Card style={{ gap: 10 }}>
      <Text variant="heading">Every month the same</Text>
      {bills.map((bill) => (
        <View key={bill.id} style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text variant="strong">{bill.purpose}</Text>
            <Text testID={`bill-${bill.purpose}`} variant="small">{nameOf(bill.paidBy)} pays, {isAdded(bill) ? 'added' : 'not added yet'}</Text>
          </View>
          <Text variant="strong">{formatRupees(bill.amount)}</Text>
          <Button label="×" kind="link" small accessibilityLabel={`Remove fixed bill ${bill.purpose}`} onPress={() => onRemove(bill.id)} style={{ width: 28 }} />
        </View>
      ))}
      {missing.length > 0 ? (
        <Button label={`Add ${missing.length === 1 ? missing[0]!.purpose : `${missing.length} bills`} to ${formatMonth(month)}`} onPress={() => onAddToMonth(missing)} />
      ) : null}
      {showsForm ? (
        <View style={{ gap: 10 }}>
          <View style={styles.row}>
            <Field label="Bill name" placeholder="Name of the bill" value={purpose} onChangeText={setPurpose} style={{ flex: 1 }} />
            <Field label="Bill amount" placeholder="Rs" keyboardType="number-pad" value={amountText} onChangeText={setAmountText} style={{ width: 104 }} />
          </View>
          <Choice label="Bill category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
          <Choice label="Bill paid by" options={people.map(({ id, name }) => ({ value: id, label: name }))} value={payer?.id ?? null} onChange={setChosenPayer} />
          {hint ? <Text variant="small" accessibilityRole="alert">{hint}</Text> : null}
          <Button label="Save this bill" kind="quiet" onPress={add} />
        </View>
      ) : (
        <Button label="+ New fixed bill" kind="quiet" onPress={() => setShowsForm(true)} />
      )}
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 10 } });
