import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { HousePerson } from '../data/houseRepository';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field } from '../ui/Field';
import { Text } from '../ui/Text';

const MOST_SHARES = 9;

type Props = {
  people: HousePerson[];
  onAdd: (name: string) => void;
  onWeight: (id: number, weight: number) => void;
  onRemove: (id: number) => void;
};

export function PeopleCard({ people, onAdd, onWeight, onRemove }: Props) {
  const [name, setName] = useState('');

  function add() {
    if (!name.trim()) return;
    onAdd(name.trim());
    setName('');
  }

  return (
    <Card style={{ gap: 10 }}>
      <Text variant="heading">People and shares</Text>
      <Text variant="small">2 shares pay twice as much as 1: a bigger room, or a couple. A change counts for new costs only.</Text>
      {people.map((person) => (
        <View key={person.id} style={styles.row}>
          <Text variant="strong" numberOfLines={1} style={{ flex: 1 }}>{person.name}</Text>
          {person.inUse ? null : (
            <Button label="×" kind="link" small accessibilityLabel={`Remove ${person.name} from the house`} onPress={() => onRemove(person.id)} style={{ width: 28 }} />
          )}
          <Button label="−" kind="quiet" small disabled={person.weight <= 1} accessibilityLabel={`One share less for ${person.name}`} onPress={() => onWeight(person.id, person.weight - 1)} style={styles.step} />
          <Text variant="strong" testID={`shares-${person.name}`} style={{ width: 24, textAlign: 'center' }}>{person.weight}</Text>
          <Button label="+" kind="quiet" small disabled={person.weight >= MOST_SHARES} accessibilityLabel={`One share more for ${person.name}`} onPress={() => onWeight(person.id, person.weight + 1)} style={styles.step} />
        </View>
      ))}
      <View style={styles.row}>
        <Field label="New person" placeholder="Name" value={name} onChangeText={setName} onSubmitEditing={add} style={{ flex: 1 }} />
        <Button label="Add" kind="quiet" accessibilityLabel="Add person" onPress={add} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  step: { width: 44 },
});
