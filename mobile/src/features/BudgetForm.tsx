import { useState } from 'react';

import { CATEGORIES, CATEGORY_NAMES, total, type Budget } from '../domain/house';
import { formatRupees } from '../domain/money';
import { parseAmount } from '../domain/number';
import { Button } from '../kit/components/Button';
import { Notice } from '../kit/components/Card';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { useFresh } from './useFresh';

type Props = { open: boolean; budget: Budget; onClose: () => void; onSave: (budget: Budget) => void };

export function BudgetForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, budget, onClose, onSave }: Props) {
  const [texts, setTexts] = useState(CATEGORIES.map((category) => (budget[category] ? String(budget[category]) : '')));
  const next = Object.fromEntries(CATEGORIES.map((category, index) => [category, Math.round(parseAmount(texts[index]!))])) as Budget;
  return (
    <Sheet open={open} title="Budget for a month" onClose={onClose} footer={<Button label="Save the budget" onPress={() => onSave(next)} />}>
      {CATEGORIES.map((category, index) => (
        <Field
          key={category}
          label={CATEGORY_NAMES[category]}
          prefix="Rs"
          placeholder="0"
          keyboardType="number-pad"
          value={texts[index]}
          onChangeText={(text) => setTexts(texts.map((old, each) => (each === index ? text : old)))}
        />
      ))}
      <Notice tone="info">{`Together ${formatRupees(total(next))}. It counts for every month.`}</Notice>
    </Sheet>
  );
}
