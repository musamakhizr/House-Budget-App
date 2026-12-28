import { useState } from 'react';
import { View } from 'react-native';

import { living, type Category, type FixedBill, type Person } from '../domain/house';
import { parseAmount } from '../domain/number';
import { Button } from '../kit/components/Button';
import { Chips } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Text } from '../kit/components/Text';
import { space } from '../kit/theme/tokens';
import { CATEGORY_OPTIONS } from './categories';
import { useFresh } from './useFresh';

type Props = {
  open: boolean;
  people: Person[];
  /** The bill to change, or null for a new one. */
  bill: FixedBill | null;
  onClose: () => void;
  onSave: (bill: Omit<FixedBill, 'id'>) => void;
  onRemove: (bill: FixedBill) => void;
};

export function BillForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, people, bill: given, onClose, onSave, onRemove }: Props) {
  const [bill] = useState(given); // it stays while the sheet slides away
  const [purpose, setPurpose] = useState(bill?.purpose ?? '');
  const [amountText, setAmountText] = useState(bill ? String(bill.amount) : '');
  const [category, setCategory] = useState<Category>(bill?.category ?? 'utilities');
  const [paidBy, setPaidBy] = useState(bill?.paidBy ?? living(people)[0]?.id ?? 0);
  const [tried, setTried] = useState(false);
  const amount = Math.round(parseAmount(amountText));

  function save() {
    if (!purpose.trim() || !amount) return setTried(true);
    onSave({ category, purpose: purpose.trim(), amount, paidBy });
  }

  return (
    <Sheet open={open} title={bill ? 'Change the fixed bill' : 'New fixed bill'} onClose={onClose} footer={<Button label="Save the bill" onPress={save} />}>
      <Field label="Name of the bill" placeholder="Internet" maxLength={60} value={purpose} onChangeText={setPurpose} error={tried && !purpose.trim() ? 'Please write a name.' : null} />
      <Field label="Amount" prefix="Rs" placeholder="0" keyboardType="number-pad" value={amountText} onChangeText={setAmountText} error={tried && !amount ? 'Please write an amount.' : null} />
      <Chips label="Category" options={CATEGORY_OPTIONS} value={category} onChange={setCategory} />
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who pays it?</Text>
        <Chips label="Who pays it?" options={living(people).map(({ id, name }) => ({ value: id, label: name }))} value={paidBy} onChange={setPaidBy} />
      </View>
      <Text variant="small" mute>{bill ? 'Months that have this bill already stay as they are.' : 'You add it to each month with one tap. Everybody in the house shares it.'}</Text>
      {bill ? <Button kind="danger" label="Delete this bill" onPress={() => onRemove(bill)} /> : null}
    </Sheet>
  );
}
