import { useState } from 'react';

import * as repository from '../data/houseRepository';
import type { Day } from '../domain/dates';
import type { Expense } from '../domain/house';
import { useToast } from '../kit/components/Feedback';
import { useData } from '../store';
import { ExpenseForm } from './ExpenseForm';

/** The form for a cost, with saving, deleting and Undo. The month and the list of all costs use the same one. */
export function useExpenseForm(day: Day) {
  const { data, change } = useData();
  const toast = useToast();
  const [shown, setShown] = useState<{ expense: Expense | null } | null>(null);

  async function save(draft: repository.ExpenseDraft) {
    const old = shown?.expense;
    setShown(null);
    if (await change((db) => repository.saveExpense(db, draft, old?.id))) toast({ text: old ? 'The cost is changed.' : `${draft.purpose} is added.` });
  }

  async function remove(expense: Expense) {
    setShown(null);
    let billId: number | null = null;
    if (!(await change(async (db) => void (billId = await repository.removeExpense(db, expense.id))))) return;
    toast({ text: `${expense.purpose} is deleted.`, action: { label: 'Undo', onPress: () => void change((db) => repository.restoreExpense(db, expense, billId)) } });
  }

  return {
    openForm: (expense: Expense | null) => setShown({ expense }),
    form: <ExpenseForm open={shown !== null} people={data.people} expense={shown?.expense ?? null} day={day} onClose={() => setShown(null)} onSave={save} onRemove={remove} />,
  };
}
