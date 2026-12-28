import { useRouter } from 'expo-router';
import { useState } from 'react';

import { findExpenses, sumOf } from '../domain/house';
import { formatRupees } from '../domain/money';
import { Card } from '../kit/components/Card';
import { SearchField } from '../kit/components/Field';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Search } from '../kit/icons';
import { useTheme } from '../kit/theme/ThemeProvider';
import { useToday } from '../kit/useToday';
import { useData } from '../store';
import { ExpenseRow } from './ExpenseRow';
import { useExpenseForm } from './useExpenseForm';

/** Every cost of every month, for the question "when did we last repair the fan?" */
export function CostsScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const { data } = useData();
  const [search, setSearch] = useState('');
  const { openForm, form } = useExpenseForm(useToday());
  const found = findExpenses(data.expenses, data.people, search);

  return (
    <>
      <Screen
        title="All costs"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        hero={<Text testID="found" color={colors.onHeroMute}>{`${found.length} ${found.length === 1 ? 'cost' : 'costs'}, ${formatRupees(sumOf(found))}`}</Text>}
        list={{
          data: found,
          keyOf: (expense) => String(expense.id),
          renderItem: ({ item }) => (
            <Card>
              <ExpenseRow expense={item} people={data.people} onPress={() => openForm(item)} />
            </Card>
          ),
          empty: <EmptyState icon={Search} title="Nothing found" text="No cost has these words, and nobody with this name has paid." />,
        }}
      >
        <SearchField label="Search a cost or who paid" value={search} onChange={setSearch} />
      </Screen>
      {form}
    </>
  );
}
