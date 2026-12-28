import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CATEGORIES, CATEGORY_NAMES, type Budget, type Category } from '../domain/house';
import { formatRupees } from '../domain/money';
import { parseAmount } from '../domain/number';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field } from '../ui/Field';
import { Meter } from '../ui/Meter';
import { Text } from '../ui/Text';

type Props = { spent: Budget; budget: Budget; onChange: (category: Category, amount: number) => void };

export function BudgetCard({ spent, budget, onChange }: Props) {
  const [editing, setEditing] = useState(false);
  return (
    <Card style={{ gap: 12 }}>
      <View style={styles.row}>
        <Text variant="heading" style={{ flex: 1 }}>Budget</Text>
        <Button label={editing ? 'Done' : 'Change'} kind="link" small accessibilityLabel={editing ? 'Budget is done' : 'Change the budget'} onPress={() => setEditing(!editing)} />
      </View>
      {CATEGORIES.map((category) => {
        const over = spent[category] > budget[category];
        return (
          <View key={category} style={{ gap: 6 }}>
            <View style={styles.row}>
              <Text style={{ flex: 1 }}>{CATEGORY_NAMES[category]}</Text>
              {editing ? (
                <Field
                  label={`Budget for ${CATEGORY_NAMES[category]}`}
                  keyboardType="number-pad"
                  defaultValue={String(budget[category])}
                  onChangeText={(text) => onChange(category, Math.round(parseAmount(text)))}
                  style={{ width: 120, textAlign: 'right' }}
                />
              ) : (
                <Text testID={`budget-${category}`} variant="small" style={over ? { color: colors.bad } : undefined}>
                  <Text variant="strong" style={over ? { color: colors.bad } : undefined}>{formatRupees(spent[category])}</Text> of {formatRupees(budget[category])}
                </Text>
              )}
            </View>
            <Meter label={`${CATEGORY_NAMES[category]} used`} value={spent[category]} limit={budget[category]} />
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 10 } });
