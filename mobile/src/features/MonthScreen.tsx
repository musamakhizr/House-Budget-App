import { useRouter } from 'expo-router';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import * as repository from '../data/houseRepository';
import { addMonths, formatMonth, monthOf } from '../domain/dates';
import { CATEGORIES, CATEGORY_NAMES, inMonth, living, monthMessage, spentByCategory, sumOf, total, whoPaysWhom, type Budget } from '../domain/house';
import { formatRupees } from '../domain/money';
import { Button, IconButton } from '../kit/components/Button';
import { Card, Notice } from '../kit/components/Card';
import { useToast } from '../kit/components/Feedback';
import { Appear, IconTile } from '../kit/components/List';
import { Meter } from '../kit/components/Progress';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { ChevronLeft, ChevronRight, Plus, Search } from '../kit/icons';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useToday } from '../kit/useToday';
import { useData } from '../store';
import { openWhatsApp } from '../whatsapp';
import { BudgetForm } from './BudgetForm';
import { CATEGORY_ICONS } from './categories';
import { ExpenseRow } from './ExpenseRow';
import { useExpenseForm } from './useExpenseForm';

export function MonthScreen() {
  const router = useRouter();
  const toast = useToast();
  const today = useToday();
  const { colors } = useTheme();
  const { data, change } = useData();
  const [month, setMonth] = useState(monthOf(today));
  const [planning, setPlanning] = useState(false);
  // A cost for another month than this one goes to its first day.
  const { openForm, form } = useExpenseForm(month === monthOf(today) ? today : `${month}-01`);

  const { people, budget } = data;
  const expenses = inMonth(data.expenses, month);
  const spent = spentByCategory(expenses);
  const planned = total(budget);
  const left = planned - total(spent);
  const missing = data.bills.filter((bill) => !data.addedBills.has(repository.billKey(bill.id, month)));
  const move = (step: number) => setMonth(monthOf(addMonths(`${month}-01`, step)));

  function share() {
    const message = monthMessage(month, people, expenses, whoPaysWhom(people, data.expenses, data.settlements));
    openWhatsApp(message).catch(() => toast({ tone: 'bad', text: 'WhatsApp could not be opened.' }));
  }

  return (
    <>
      <Screen
        title="House budget"
        actions={
          data.expenses.length ? (
            <>
              <IconButton icon={Search} label="Search all costs" on="hero" onPress={() => router.push('/costs')} />
              <IconButton icon={MessageCircle} label="Send the month to the group" on="hero" onPress={share} />
            </>
          ) : null
        }
        hero={
          <View style={{ gap: space.m }}>
            <View style={styles.month}>
              <IconButton icon={ChevronLeft} label="Month before" on="hero" onPress={() => move(-1)} />
              <Text testID="month" variant="strong" color={colors.onHero} style={{ flex: 1, textAlign: 'center' }}>{formatMonth(month)}</Text>
              <IconButton icon={ChevronRight} label="Month after" on="hero" onPress={() => move(1)} />
            </View>
            <View>
              <Text variant="small" color={colors.onHeroMute}>{planned ? (left < 0 ? 'Over the budget' : 'Left to spend') : 'Spent together'}</Text>
              <Text testID="left" variant="huge" color={colors.onHero} adjustsFontSizeToFit numberOfLines={1}>{formatRupees(planned ? Math.abs(left) : total(spent))}</Text>
            </View>
            {planned ? (
              <View style={{ gap: space.s }}>
                <Meter label="Budget used" value={total(spent)} limit={planned} color={colors.link} back={colors.heroSoft} />
                <Text testID="spent" variant="small" color={colors.onHeroMute}>{`${formatRupees(total(spent))} spent of ${formatRupees(planned)}`}</Text>
              </View>
            ) : null}
          </View>
        }
        fab={living(people).length ? { label: 'Add a cost', icon: Plus, onPress: () => openForm(null) } : undefined}
      >
        {living(people).length ? (
          <>
            {missing.length ? (
              <Appear>
                <Notice
                  tone="info"
                  action={
                    <Button
                      small
                      label="Add"
                      accessibilityLabel={missing.length === 1 ? `Add ${missing[0]!.purpose} to this month` : `Add ${missing.length} bills to this month`}
                      onPress={() =>
                        change(async (db) => {
                          for (const bill of missing) await repository.addBillToMonth(db, bill, `${month}-01`);
                        })
                      }
                    />
                  }
                >
                  {`Not in this month yet:\n${missing.map((bill) => bill.purpose).join(', ')}, ${formatRupees(sumOf(missing))}`}
                </Notice>
              </Appear>
            ) : null}
            <BudgetCard spent={spent} budget={budget} onChange={() => setPlanning(true)} />
            {expenses.length ? (
              <Card title="Costs">
                {expenses.map((expense) => (
                  <Appear key={expense.id}>
                    <ExpenseRow expense={expense} people={people} onPress={() => openForm(expense)} />
                  </Appear>
                ))}
              </Card>
            ) : (
              <EmptyState icon={ReceiptText} title="No costs in this month" text="Add what somebody has paid for the house. The app shares it out." />
            )}
          </>
        ) : (
          <EmptyState
            icon={Users}
            title="Who lives here?"
            text="Add the people of the house first. Then write down who pays for what."
            action={{ label: 'Add the people', onPress: () => router.navigate('/house') }}
          />
        )}
      </Screen>
      {form}
      <BudgetForm
        open={planning}
        budget={budget}
        onClose={() => setPlanning(false)}
        onSave={async (next) => {
          setPlanning(false);
          if (await change((db) => repository.saveBudget(db, next))) toast({ text: 'The budget is saved.' });
        }}
      />
    </>
  );
}

function BudgetCard({ spent, budget, onChange }: { spent: Budget; budget: Budget; onChange: () => void }) {
  const { colors } = useTheme();
  if (!total(budget)) {
    return (
      <Card title="Budget">
        <Text mute>How much may the house cost in a month? With a budget you see what is left.</Text>
        <Button kind="quiet" label="Set a budget" onPress={onChange} />
      </Card>
    );
  }
  return (
    <Card title="Budget" action={<Button kind="link" small label="Change" accessibilityLabel="Change the budget" onPress={onChange} />}>
      {CATEGORIES.map((category) => {
        const over = spent[category] > budget[category];
        return (
          <View key={category} style={styles.category}>
            <IconTile icon={CATEGORY_ICONS[category]} size={38} />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.line}>
                <Text variant="strong" style={{ flex: 1 }}>{CATEGORY_NAMES[category]}</Text>
                <Text testID={`budget-${category}`} variant="small" color={over ? colors.bad : colors.mute}>
                  <Text variant="small" color={over ? colors.bad : colors.ink}>{formatRupees(spent[category])}</Text> of {formatRupees(budget[category])}
                </Text>
              </View>
              <Meter label={`${CATEGORY_NAMES[category]} used`} value={spent[category]} limit={budget[category]} height={8} />
            </View>
          </View>
        );
      })}
    </Card>
  );
}

const styles = StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', gap: space.s },
  category: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: 4 },
  line: { flexDirection: 'row', alignItems: 'baseline', gap: space.s },
});
