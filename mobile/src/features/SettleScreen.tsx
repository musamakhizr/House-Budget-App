import HandCoins from 'lucide-react-native/icons/hand-coins';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Scale from 'lucide-react-native/icons/scale';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import * as repository from '../data/houseRepository';
import { formatDay } from '../domain/dates';
import { askMessage, nameOf, personSums, sumOf, whoPaysWhom, type PersonSum, type Settlement } from '../domain/house';
import { formatRupees } from '../domain/money';
import type { Payment } from '../domain/settle';
import { Button, IconButton } from '../kit/components/Button';
import { Card } from '../kit/components/Card';
import { useToast } from '../kit/components/Feedback';
import { Appear, Avatar, Badge, IconTile, ListRow } from '../kit/components/List';
import { SuccessMark } from '../kit/components/Progress';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Check, Trash } from '../kit/icons';
import { useTheme } from '../kit/theme/ThemeProvider';
import { radius, space } from '../kit/theme/tokens';
import { useToday } from '../kit/useToday';
import { useData } from '../store';
import { openWhatsApp } from '../whatsapp';
import { PaymentForm } from './PaymentForm';

const FIRST_SHOWN = 4;

/** Counts all months, so nothing is lost when a month ends. */
export function SettleScreen() {
  const toast = useToast();
  const today = useToday();
  const { colors } = useTheme();
  const { data, change } = useData();
  const [adding, setAdding] = useState(false);
  const [showsAll, setShowsAll] = useState(false);
  const { people, expenses, settlements } = data;
  const payments = whoPaysWhom(people, expenses, settlements);

  async function remove(settlement: Settlement) {
    if (!(await change((db) => repository.removeSettlement(db, settlement.id)))) return;
    toast({ text: 'The payment is taken back.', action: { label: 'Undo', onPress: () => void change((db) => repository.addSettlement(db, settlement)) } });
  }

  return (
    <>
      <Screen
        title="Who pays whom"
        hero={
          expenses.length ? (
            <View>
              <Text variant="small" color={colors.onHeroMute}>Open between you, in all months</Text>
              <Text testID="open-total" variant="huge" color={colors.onHero} adjustsFontSizeToFit numberOfLines={1}>{formatRupees(sumOf(payments))}</Text>
            </View>
          ) : null
        }
      >
        {payments.length ? (
          <Card title="Still to pay">
            {payments.map((payment) => (
              <Appear key={`${payment.from}-${payment.to}`}>
                <PaymentRow payment={payment} />
              </Appear>
            ))}
          </Card>
        ) : expenses.length ? (
          <Card style={{ alignItems: 'center' }}>
            <SuccessMark size={72} />
            <Text variant="heading">Everyone is even</Text>
          </Card>
        ) : (
          <EmptyState icon={Scale} title="Nothing to settle yet" text="As soon as there are costs, you see here who pays whom." />
        )}

        {expenses.length ? (
          <Card title="The sum for each">
            {personSums(people, expenses, settlements).map((person) => <PersonRow key={person.id} person={person} />)}
          </Card>
        ) : null}

        {people.length > 1 ? (
          <Card title="Payments between you">
            {settlements.length ? null : <Text mute>Nothing paid back yet.</Text>}
            {settlements.slice(0, showsAll ? undefined : FIRST_SHOWN).map((settlement) => {
              const text = `${nameOf(people, settlement.from)} paid ${nameOf(people, settlement.to)}`;
              return (
                <Appear key={settlement.id}>
                  <ListRow
                    testID="done"
                    leading={<IconTile icon={Check} color={colors.good} back={colors.goodSoft} size={38} />}
                    title={text}
                    detail={`${formatRupees(settlement.amount)}, ${formatDay(settlement.paidOn)}`}
                    trailing={<IconButton icon={Trash} label={`Remove: ${text} ${formatRupees(settlement.amount)}, ${formatDay(settlement.paidOn)}`} onPress={() => remove(settlement)} />}
                  />
                </Appear>
              );
            })}
            {settlements.length > FIRST_SHOWN && !showsAll ? <Button kind="link" label={`Show all ${settlements.length}`} onPress={() => setShowsAll(true)} /> : null}
            <Button kind="quiet" icon={HandCoins} label="Write down a payment" onPress={() => setAdding(true)} />
          </Card>
        ) : null}
      </Screen>
      <PaymentForm
        open={adding}
        people={people}
        likely={payments[0]}
        today={today}
        onClose={() => setAdding(false)}
        onSave={async (settlement) => {
          setAdding(false);
          if (await change((db) => repository.addSettlement(db, settlement))) toast({ text: 'The payment is saved.' });
        }}
      />
    </>
  );
}

function PaymentRow({ payment }: { payment: Payment }) {
  const toast = useToast();
  const today = useToday();
  const { colors } = useTheme();
  const { data, change } = useData();
  const from = nameOf(data.people, payment.from);
  const to = nameOf(data.people, payment.to);
  return (
    <View testID="payment" style={[styles.payment, { backgroundColor: colors.linkSoft }]}>
      <View style={{ flex: 1 }}>
        <Text>
          <Text variant="strong">{from}</Text> pays <Text variant="strong">{to}</Text>
        </Text>
        <Text variant="heading">{formatRupees(payment.amount)}</Text>
      </View>
      <IconButton
        icon={MessageCircle}
        label={`Ask ${from} in WhatsApp`}
        onPress={() => openWhatsApp(askMessage(data.people, payment)).catch(() => toast({ tone: 'bad', text: 'WhatsApp could not be opened.' }))}
      />
      <Button
        small
        icon={Check}
        label="Paid"
        accessibilityLabel={`${from} paid ${to}`}
        onPress={async () => {
          if (await change((db) => repository.pay(db, payment, today))) toast({ text: `${from} has paid ${to}.` });
        }}
      />
    </View>
  );
}

/** Shows how the result comes about, so that everybody can believe it. */
function PersonRow({ person }: { person: PersonSum }) {
  const { open, settled } = person;
  const lines = [`Share ${formatRupees(person.share)}`, `Paid ${formatRupees(person.paid)}`];
  if (settled) lines.push(`${settled > 0 ? 'Gave back' : 'Got back'} ${formatRupees(Math.abs(settled))}`);
  return (
    <View testID={`person-${person.name}`} style={styles.person}>
      <Avatar name={person.name} />
      <View style={{ flex: 1 }}>
        <Text variant="strong" numberOfLines={1}>{person.name}</Text>
        {lines.map((line) => <Text key={line} variant="small" mute>{line}</Text>)}
      </View>
      <View style={{ alignItems: 'flex-end', gap: 3 }}>
        {open ? <Text variant="strong">{formatRupees(Math.abs(open))}</Text> : null}
        <Badge tone={open > 0 ? 'good' : open < 0 ? 'warn' : 'neutral'} label={open > 0 ? 'gets back' : open < 0 ? 'has to pay' : 'even'} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  payment: { flexDirection: 'row', alignItems: 'center', gap: space.s, borderRadius: radius.m, padding: space.m },
  person: { flexDirection: 'row', alignItems: 'center', gap: space.m, paddingVertical: 4 },
});
