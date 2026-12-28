import UserPlus from 'lucide-react-native/icons/user-plus';
import Users from 'lucide-react-native/icons/users';
import { useState } from 'react';

import * as repository from '../data/houseRepository';
import { living, nameOf, sumOf, type FixedBill, type Person } from '../domain/house';
import { formatRupees } from '../domain/money';
import { Button } from '../kit/components/Button';
import { Card } from '../kit/components/Card';
import { useToast } from '../kit/components/Feedback';
import { Appear, Avatar, Badge, IconTile, ListRow } from '../kit/components/List';
import { Screen } from '../kit/components/Screen';
import { EmptyState } from '../kit/components/States';
import { Text } from '../kit/components/Text';
import { Plus } from '../kit/icons';
import { useData } from '../store';
import { BillForm } from './BillForm';
import { CATEGORY_ICONS } from './categories';
import { PersonForm } from './PersonForm';

export function HouseScreen() {
  const toast = useToast();
  const { data, change } = useData();
  const [personForm, setPersonForm] = useState<{ person: repository.HousePerson | null } | null>(null);
  const [billForm, setBillForm] = useState<{ bill: FixedBill | null } | null>(null);
  const { people, bills } = data;
  const count = living(people).length;

  async function savePerson(draft: Omit<Person, 'id'>) {
    const id = personForm?.person?.id;
    setPersonForm(null);
    if (await change((db) => repository.savePerson(db, draft, id))) toast({ text: `${draft.name} is saved.` });
  }

  async function saveBill(draft: Omit<FixedBill, 'id'>) {
    const id = billForm?.bill?.id;
    setBillForm(null);
    if (await change((db) => repository.saveBill(db, draft, id))) toast({ text: `${draft.purpose} is saved.` });
  }

  return (
    <>
      <Screen title="The house" subtitle={people.length ? `${count} ${count === 1 ? 'person' : 'people'}` : undefined}>
        {people.length ? (
          <Card title="People">
            {people.map((person) => (
              <Appear key={person.id}>
                <ListRow
                  testID={`person-${person.name}`}
                  leading={<Avatar name={person.name} />}
                  title={person.name}
                  detail={`${person.weight} ${person.weight === 1 ? 'share' : 'shares'} of each cost`}
                  below={person.movedOut ? <Badge label="moved out" /> : undefined}
                  arrow
                  accessibilityLabel={`Change ${person.name}`}
                  onPress={() => setPersonForm({ person })}
                />
              </Appear>
            ))}
            <Button kind="quiet" icon={UserPlus} label="Add a person" onPress={() => setPersonForm({ person: null })} />
          </Card>
        ) : (
          <EmptyState icon={Users} title="Who lives here?" text="Add everybody who shares the costs, also yourself." action={{ label: 'Add the first person', onPress: () => setPersonForm({ person: null }) }} />
        )}
        {count ? (
          <Card title="Every month the same">
            {bills.length ? null : <Text mute>Rent or internet: write it once here, and add it to each month with one tap.</Text>}
            {bills.map((bill) => (
              <Appear key={bill.id}>
                <ListRow
                  testID="bill"
                  leading={<IconTile icon={CATEGORY_ICONS[bill.category]} />}
                  title={bill.purpose}
                  detail={`${nameOf(people, bill.paidBy)} pays`}
                  value={formatRupees(bill.amount)}
                  arrow
                  accessibilityLabel={`Change ${bill.purpose}, ${formatRupees(bill.amount)}`}
                  onPress={() => setBillForm({ bill })}
                />
              </Appear>
            ))}
            {bills.length > 1 ? <Text variant="small" mute>{`Together ${formatRupees(sumOf(bills))} a month`}</Text> : null}
            <Button kind="quiet" icon={Plus} label="Add a fixed bill" onPress={() => setBillForm({ bill: null })} />
          </Card>
        ) : null}
      </Screen>
      <PersonForm
        open={personForm !== null}
        house={data}
        person={personForm?.person ?? null}
        onClose={() => setPersonForm(null)}
        onSave={savePerson}
        onRemove={async (person) => {
          setPersonForm(null);
          if (await change((db) => repository.removePerson(db, person.id))) toast({ text: `${person.name} is removed.` });
        }}
      />
      <BillForm
        open={billForm !== null}
        people={people}
        bill={billForm?.bill ?? null}
        onClose={() => setBillForm(null)}
        onSave={saveBill}
        onRemove={async (bill) => {
          setBillForm(null);
          if (await change((db) => repository.removeBill(db, bill.id))) toast({ text: `${bill.purpose} is deleted. Months that have it keep it.` });
        }}
      />
    </>
  );
}
