import { StyleSheet, View } from 'react-native';

import { formatDay } from '../domain/dates';
import type { Expense, Person } from '../domain/house';
import { formatRupees } from '../domain/money';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Text } from '../ui/Text';

type Props = { people: Person[]; expenses: Expense[]; onRemove: (id: number) => void };

export function ExpensesCard({ people, expenses, onRemove }: Props) {
  const nameOf = (id: number) => people.find((person) => person.id === id)?.name ?? '';
  const sharedBy = ({ weights }: Expense) =>
    weights.length === people.length ? 'for everyone' : `for ${weights.map(({ personId }) => nameOf(personId)).join(', ')}`;
  return (
    <Card style={{ gap: 10 }}>
      <Text variant="heading">Costs of this month</Text>
      {expenses.length === 0 ? <Text>Nothing yet.</Text> : null}
      {expenses.map((expense) => (
        <View key={expense.id} testID="expense" style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text variant="strong">{expense.purpose}</Text>
            <Text variant="small">{nameOf(expense.paidBy)} paid, {sharedBy(expense)}, {formatDay(expense.spentOn)}</Text>
          </View>
          <Text variant="strong">{formatRupees(expense.amount)}</Text>
          <Button label="×" kind="link" small accessibilityLabel={`Remove ${expense.purpose}`} onPress={() => onRemove(expense.id)} style={{ width: 28 }} />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, borderTopWidth: 1, borderTopColor: '#ece7fb', paddingTop: 10 },
});
