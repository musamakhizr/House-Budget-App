import { useState } from 'react';

import type { House, HousePerson } from '../data/houseRepository';
import { MOST_SHARES, moveOutProblem, nameProblem, type Person } from '../domain/house';
import { Button } from '../kit/components/Button';
import { Notice } from '../kit/components/Card';
import { NumberStepper, SwitchRow } from '../kit/components/Choices';
import { Field } from '../kit/components/Field';
import { Sheet } from '../kit/components/Sheet';
import { Text } from '../kit/components/Text';
import { useFresh } from './useFresh';

type Props = {
  open: boolean;
  house: House;
  /** The person to change, or null for a new one. */
  person: HousePerson | null;
  onClose: () => void;
  onSave: (person: Omit<Person, 'id'>) => void;
  onRemove: (person: HousePerson) => void;
};

export function PersonForm(props: Props) {
  return <Form key={useFresh(props.open)} {...props} />;
}

function Form({ open, house, person: given, onClose, onSave, onRemove }: Props) {
  const [person] = useState(given); // it stays while the sheet slides away
  const [name, setName] = useState(person?.name ?? '');
  const [weight, setWeight] = useState(person?.weight ?? 1);
  const [movedOut, setMovedOut] = useState(person?.movedOut ?? false);
  const [tried, setTried] = useState(false);
  const wrongName = nameProblem(name.trim(), house.people.filter(({ id }) => id !== person?.id));
  const stays = person && movedOut ? moveOutProblem(person, house.bills) : null;

  return (
    <Sheet
      open={open}
      title={person ? 'Change the person' : 'New person'}
      onClose={onClose}
      footer={<Button label="Save the person" onPress={() => (wrongName || stays ? setTried(true) : onSave({ name: name.trim(), weight, movedOut }))} />}
    >
      <Field label="Name" autoCapitalize="words" maxLength={40} value={name} onChangeText={setName} error={tried ? wrongName : null} />
      <NumberStepper label="Shares" value={weight} min={1} max={MOST_SHARES} onChange={setWeight} />
      <Text variant="small" mute>2 shares pay twice as much as 1: a bigger room, or a couple. A change counts for new costs only.</Text>
      {person ? <SwitchRow label="Has moved out" detail="Shares nothing new. Old costs stay as they are." value={movedOut} onChange={setMovedOut} /> : null}
      {stays ? <Notice tone="bad">{stays}</Notice> : null}
      {person && !person.inUse ? <Button kind="danger" label="Remove this person" onPress={() => onRemove(person)} /> : null}
    </Sheet>
  );
}
