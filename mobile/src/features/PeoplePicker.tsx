import { Pressable, StyleSheet, View } from 'react-native';

import type { Person } from '../domain/house';
import { colors, radius } from '../theme';
import { Text } from '../ui/Text';

type Props = { people: Pick<Person, 'id' | 'name'>[]; without: number[]; onChange: (without: number[]) => void };

/** Everyone takes part until somebody is tapped away. */
export function PeoplePicker({ people, without, onChange }: Props) {
  return (
    <View style={styles.group}>
      {people.map(({ id, name }) => {
        const takesPart = !without.includes(id);
        return (
          <Pressable
            key={id}
            accessibilityRole="checkbox"
            accessibilityLabel={`${name} shares this`}
            accessibilityState={{ checked: takesPart }}
            aria-checked={takesPart}
            onPress={() => onChange(takesPart ? [...without, id] : without.filter((other) => other !== id))}
            style={[styles.option, takesPart && { backgroundColor: colors.ink }]}
          >
            <Text variant="strong" style={{ fontSize: 15, lineHeight: 20, color: takesPart ? colors.card : colors.mute }}>
              {takesPart ? '✓ ' : ''}{name}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  option: { minHeight: 42, borderRadius: radius.control, paddingHorizontal: 14, justifyContent: 'center', backgroundColor: colors.soft },
});
