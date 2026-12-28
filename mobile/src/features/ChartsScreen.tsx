import ChartColumn from 'lucide-react-native/icons/chart-column';
import { useState } from 'react';

import { formatMonth, monthOf } from '../domain/dates';
import { CATEGORIES, CATEGORY_NAMES, inMonth, laidOut, lastMonths, spentByCategory, total, usualMonth, type Category } from '../domain/house';
import { formatRupees, shortAmount } from '../domain/money';
import { Card } from '../kit/components/Card';
import { BarChart, DonutChart } from '../kit/components/Charts';
import { Chips } from '../kit/components/Choices';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { useToday } from '../kit/useToday';
import { useData } from '../store';

const MONTHS_SHOWN = 6;

const FILTERS: { value: Category | 'all'; label: string }[] = [{ value: 'all', label: 'All' }, ...CATEGORIES.map((value) => ({ value, label: CATEGORY_NAMES[value] }))];

export function ChartsScreen() {
  const { data } = useData();
  const [filter, setFilter] = useState<Category | 'all'>('all');
  const month = monthOf(useToday());

  if (!data.expenses.length) {
    return (
      <Screen title="Charts">
        <EmptyState icon={ChartColumn} title="Nothing to compare yet" text="After the first costs you see here where the money goes, month by month." />
      </Screen>
    );
  }
  const months = lastMonths(data.expenses, month, MONTHS_SHOWN, filter === 'all' ? null : filter);
  const usual = usualMonth(months);
  const spent = spentByCategory(inMonth(data.expenses, month));
  const payers = laidOut(data.people, data.expenses.filter((expense) => monthOf(expense.spentOn) >= months[0]!.month && monthOf(expense.spentOn) <= month));

  return (
    <Screen title="Charts" subtitle="Where the money goes">
      <Card title="The last six months">
        <Chips label="Costs in the chart" options={FILTERS} value={filter} onChange={setFilter} />
        <BarChart
          label="Costs of the last six months"
          bars={months.map((each) => ({ label: formatMonth(each.month).slice(0, 3), value: each.amount, strong: each.month === month }))}
          format={shortAmount}
        />
        {usual === null ? null : <Text testID="usual" variant="small" mute>{`Before this month it was ${formatRupees(usual)} a month on average.`}</Text>}
      </Card>
      <Card title={formatMonth(month)}>
        {total(spent) ? (
          <DonutChart
            label={`Costs of ${formatMonth(month)} by category`}
            slices={CATEGORIES.filter((category) => spent[category]).map((category) => ({ label: CATEGORY_NAMES[category], value: spent[category] }))}
            format={formatRupees}
            size={104}
          />
        ) : (
          <Text mute>No costs in this month yet.</Text>
        )}
      </Card>
      {payers.length ? (
        <Card title="Who laid out the money">
          <DonutChart label="Money laid out in the last six months" slices={payers} format={formatRupees} size={104} />
          <Text variant="small" mute>In the last six months. Laying out more is not paying more: the settling makes it fair.</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
