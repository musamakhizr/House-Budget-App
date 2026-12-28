import { TABLES } from '../data/database';
import { Screen } from '../kit/components/Screen';
import { AboutCard, AppearanceCard, DataCard } from '../kit/screens/SettingsParts';
import { useData } from '../store';

export function SettingsScreen() {
  const { change } = useData();
  return (
    <Screen title="Settings">
      <AppearanceCard />
      <DataCard tables={TABLES} change={change} />
      <AboutCard
        privacy="The costs and the names of the people are saved only on this phone. The app has no account, no advertising and no tracking, and it never moves money. A message leaves the phone only when you send it in WhatsApp yourself."
        help={[
          { question: 'What is a share?', answer: 'Everybody has 1 share. With 2 shares a person pays twice as much: for a bigger room, or for a couple.' },
          { question: 'Somebody had nothing from a cost', answer: 'Open the cost and tap the name under “Who shares it?”. The others share it.' },
          { question: 'Somebody moves out', answer: 'Open the person in “House” and switch on “Has moved out”. New costs are shared by the others. What is still open stays in “Settle”.' },
          { question: 'Can we all write in the same book?', answer: 'No. The book is on one phone. One person writes the costs down and sends the month to the group.' },
        ]}
      />
    </Screen>
  );
}
