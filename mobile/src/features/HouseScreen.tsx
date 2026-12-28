import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import * as repository from '../data/houseRepository';
import { useWriteQueue } from '../data/useWriteQueue';
import { addMonths, formatMonth, monthOf } from '../domain/dates';
import { monthMessage, spentByCategory, total, whoPaysWhom } from '../domain/house';
import { formatRupees } from '../domain/money';
import { isOpen } from '../domain/settle';
import { colors } from '../theme';
import { Button } from '../ui/Button';
import { Screen } from '../ui/Screen';
import { Text } from '../ui/Text';
import { openWhatsApp } from '../whatsapp';
import { BillsCard } from './BillsCard';
import { BudgetCard } from './BudgetCard';
import { ExpenseForm } from './ExpenseForm';
import { ExpensesCard } from './ExpensesCard';
import { PeopleCard } from './PeopleCard';
import { SettleCard } from './SettleCard';
import { useToday } from './useToday';

export function HouseScreen() {
  const db = useSQLiteContext();
  const today = useToday();
  const { enqueue, problem } = useWriteQueue();
  const [house, setHouse] = useState<repository.House | null>(null);
  const [month, setMonth] = useState(monthOf(today));
  const [notice, setNotice] = useState<string | null>(null);

  /** Does the work, then shows what the database holds now. */
  function change(work: () => Promise<void>) {
    setNotice(null);
    enqueue(async () => {
      await work();
      setHouse(await repository.loadHouse(db));
    });
  }

  useEffect(() => {
    enqueue(async () => setHouse(await repository.loadHouse(db)));
  }, [db, enqueue]);

  if (!house) return <Screen problem={problem}>{null}</Screen>;

  const { people, budget, bills } = house;
  const expenses = house.expenses.filter((expense) => monthOf(expense.spentOn) === month);
  const spent = spentByCategory(expenses);
  const payments = whoPaysWhom(people, house.expenses, house.settlements);
  // A cost for another month than this one goes to its first day.
  const day = month === monthOf(today) ? today : `${month}-01`;
  const left = total(budget) - total(spent);
  const moveMonth = (step: number) => setMonth(monthOf(addMonths(`${month}-01`, step)));

  function share() {
    setNotice(null);
    openWhatsApp(monthMessage(month, people, expenses, payments)).catch(() => setNotice('WhatsApp could not be opened.'));
  }

  return (
    <Screen problem={problem ?? notice}>
      <Text variant="title" accessibilityRole="header" style={{ color: colors.onBackground }}>House budget</Text>
      <View style={styles.month}>
        <Button label="‹" small kind="quiet" accessibilityLabel="Month before" onPress={() => moveMonth(-1)} style={styles.arrow} />
        <Text testID="month" variant="strong" style={{ flex: 1, textAlign: 'center' }}>{formatMonth(month)}</Text>
        <Button label="›" small kind="quiet" accessibilityLabel="Month after" onPress={() => moveMonth(1)} style={styles.arrow} />
      </View>
      <View>
        <Text variant="small" style={{ color: colors.muteOnBackground }}>Spent together</Text>
        <Text testID="spent" variant="huge" adjustsFontSizeToFit numberOfLines={1}>{formatRupees(total(spent))}</Text>
        <Text testID="budget-left" variant="small" style={{ color: left < 0 ? colors.bad : colors.muteOnBackground }}>
          {left < 0 ? `${formatRupees(-left)} over the budget` : `${formatRupees(left)} left in the budget`}
        </Text>
      </View>

      <SettleCard
        people={people}
        payments={payments}
        settlements={house.settlements}
        onPaid={(payment) =>
          change(async () => {
            const now = await repository.loadHouse(db);
            if (isOpen(payment, whoPaysWhom(now.people, now.expenses, now.settlements))) {
              await repository.addSettlement(db, { ...payment, paidOn: today });
            }
          })
        }
        onRemove={(id) => change(() => repository.removeSettlement(db, id))}
        onShare={share}
      />
      <BudgetCard spent={spent} budget={budget} onChange={(category, amount) => change(() => repository.saveBudget(db, category, amount))} />
      <ExpensesCard people={people} expenses={expenses} onRemove={(id) => change(() => repository.removeExpense(db, id))} />
      <ExpenseForm people={people} spentOn={day} onAdd={(expense) => change(() => repository.addExpense(db, expense))} />
      <BillsCard
        people={people}
        bills={bills}
        isAdded={(bill) => house.addedBills.has(repository.billKey(bill.id, month))}
        month={month}
        onAddToMonth={(missing) =>
          change(async () => {
            for (const bill of missing) await repository.addBillToMonth(db, bill, `${month}-01`);
          })
        }
        onAdd={(bill) => change(() => repository.addBill(db, bill))}
        onRemove={(id) => change(() => repository.removeBill(db, id))}
      />
      <PeopleCard
        people={people}
        onAdd={(name) =>
          change(async () => {
            if (!(await repository.addPerson(db, name))) setNotice(`${name} is already in the house.`);
          })
        }
        onWeight={(id, weight) => change(() => repository.saveWeight(db, id, weight))}
        onRemove={(id) => change(() => repository.removePerson(db, id))}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  month: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  arrow: { width: 52, backgroundColor: colors.card },
});
