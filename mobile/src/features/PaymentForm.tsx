import { useState } from 'react';
import { View } from 'react-native';

import type { Day } from '../domain/dates';
import type { Person, Settlement } from '../domain/house';
import { parseAmount } from '../domain/number';
import type { Payment } from '../domain/settle';
import { Button } from '../kit/components/Button';
import { DateField } from '../kit/components/Calendar';
import { Chips } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Text } from '../kit/components/Text';
import { useTheme } from '../kit/theme/ThemeProvider';
import { space } from '../kit/theme/tokens';
import { useFresh } from './useFresh';

type Props = {
  open: boolean;
  people: Person[];
  /** The largest open payment is filled in. */
  likely: Payment | undefined;
  today: Day;
  onClose: () => void;
  onSave: (settlement: Omit<Settlement, 'id'>) => void;
};

/** For a part of an open sum, or money that was given in advance. */
export function PaymentForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, people, likely, today, onClose, onSave }: Props) {
  const { colors } = useTheme();
  const [from, setFrom] = useState(likely?.from ?? people[1]?.id ?? 0);
  const [to, setTo] = useState(likely?.to ?? people[0]?.id ?? 0);
  const [text, setText] = useState('');
  const [paidOn, setPaidOn] = useState(today);
  const [tried, setTried] = useState(false);
  const amount = Math.round(parseAmount(text));
  const options = people.map(({ id, name }) => ({ value: id, label: name }));

  return (
    <Sheet
      open={open}
      title="New payment"
      onClose={onClose}
      footer={<Button label="Save the payment" onPress={() => (!amount || from === to ? setTried(true) : onSave({ from, to, amount, paidOn }))} />}
    >
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who gave the money?</Text>
        <Chips label="Who gave the money?" options={options} value={from} onChange={setFrom} />
      </View>
      <View style={{ gap: space.s }}>
        <Text variant="small" mute>Who got it?</Text>
        <Chips label="Who got it?" options={options} value={to} onChange={setTo} />
        {tried && from === to ? <Text variant="small" color={colors.bad} accessibilityRole="alert">Please choose two different people.</Text> : null}
      </View>
      <Field label="Amount" prefix="Rs" placeholder="0" keyboardType="number-pad" value={text} onChangeText={setText} error={tried && !amount ? 'Please write an amount.' : null} />
      <DateField label="Day" value={paidOn} today={today} max={today} onChange={setPaidOn} />
    </Sheet>
  );
}
