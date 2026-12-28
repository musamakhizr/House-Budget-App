import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import House from 'lucide-react-native/icons/house';
import Scale from 'lucide-react-native/icons/scale';
import Wallet from 'lucide-react-native/icons/wallet';

import { brand } from '../brand';
import { DATABASE_NAME, prepareDatabase, TABLES } from '../data/database';
import { KitProvider } from '../kit/KitProvider';
import { WelcomeGate } from '../kit/screens/WelcomeGate';
import { DataProvider, useData } from '../store';

const PAGES = [
  { icon: House, title: 'One book for the house', text: 'Write down rent, bills and groceries, and who paid. For flatmates and for families.' },
  { icon: Wallet, title: 'See what is left', text: 'Set a budget for the month. The app shows how much of it is used, long before the month ends.' },
  { icon: Scale, title: 'Everybody pays a fair part', text: 'A big room can carry two shares. The app finds out who pays whom, with as few payments as possible.' },
];

export default function RootLayout() {
  return (
    <KitProvider brand={brand}>
      <SQLiteProvider databaseName={DATABASE_NAME} onInit={prepareDatabase}>
        <DataProvider>
          <Pages />
        </DataProvider>
      </SQLiteProvider>
    </KitProvider>
  );
}

function Pages() {
  const { data, change } = useData();
  // "Start" may only remove invented examples, never the data of somebody who comes from version 1.
  return (
    <WelcomeGate pages={PAGES} tables={data.onlyExamples ? TABLES : []} change={change}>
      <Stack screenOptions={{ headerShown: false }} />
    </WelcomeGate>
  );
}
