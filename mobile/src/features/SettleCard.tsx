import { StyleSheet, View } from 'react-native';

import type { Person, Settlement } from '../domain/house';
import { formatDay } from '../domain/dates';
import { formatRupees } from '../domain/money';
import type { Payment } from '../domain/settle';
import { colors, radius } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Text } from '../ui/Text';

const SHOWN_SETTLEMENTS = 5;

type Props = {
  people: Person[];
  payments: Payment[];
  settlements: Settlement[];
  onPaid: (payment: Payment) => void;
  onRemove: (id: number) => void;
  onShare: () => void;
};

/** Counts all months, so nothing is lost when a month ends. */
export function SettleCard({ people, payments, settlements, onPaid, onRemove, onShare }: Props) {
  const nameOf = (id: number) => people.find((person) => person.id === id)?.name ?? '';
  return (
    <Card style={{ gap: 8 }}>
      <Text variant="heading">Who pays whom</Text>
      {payments.length === 0 ? <Text style={styles.payment}>Everyone is even.</Text> : null}
      {payments.map((payment) => (
        <View key={`${payment.from}-${payment.to}`} testID="payment" style={[styles.payment, styles.row]}>
          <Text style={{ flex: 1 }}>
            <Text variant="strong">{nameOf(payment.from)}</Text> pays <Text variant="strong">{nameOf(payment.to)}</Text>{'\n'}
            {formatRupees(payment.amount)}
          </Text>
          <Button label="Paid" small accessibilityLabel={`${nameOf(payment.from)} paid ${nameOf(payment.to)}`} onPress={() => onPaid(payment)} />
        </View>
      ))}
      <Button label="Send the month to the group" kind="quiet" onPress={onShare} />
      {settlements.slice(0, SHOWN_SETTLEMENTS).map((settlement) => (
        <View key={settlement.id} style={styles.row}>
          <Text variant="small" style={{ flex: 1 }}>
            {nameOf(settlement.from)} paid {nameOf(settlement.to)} {formatRupees(settlement.amount)} on {formatDay(settlement.paidOn)}
          </Text>
          <Button
            label="×"
            kind="link"
            small
            accessibilityLabel={`Remove payment of ${nameOf(settlement.from)} to ${nameOf(settlement.to)}`}
            onPress={() => onRemove(settlement.id)}
            style={{ width: 28 }}
          />
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  payment: { backgroundColor: colors.soft, borderRadius: radius.control, paddingVertical: 12, paddingHorizontal: 14 },
});
