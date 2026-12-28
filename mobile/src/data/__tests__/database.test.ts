import type { SQLiteDatabase } from 'expo-sqlite';

import { monthOf, toDay } from '../../domain/dates';
import { inMonth, sumOf, whoPaysWhom } from '../../domain/house';
import { clearTables } from '../../kit/data/database';
import { MIGRATIONS, prepareDatabase, TABLES } from '../database';
import { addBillToMonth, loadHouse, pay, removeExpense, removePerson, restoreExpense, saveBill, saveExpense, savePerson, type House } from '../houseRepository';

type Value = string | number | null;
type Statement = { run: (...values: Value[]) => { changes: number; lastInsertRowid: number | bigint }; get: (...values: Value[]) => unknown; all: (...values: Value[]) => unknown[] };
type Database = { exec: (sql: string) => void; prepare: (sql: string) => Statement };

const { DatabaseSync } = jest.requireActual<{ DatabaseSync: new (path: string) => Database }>('node:sqlite');

/** A real SQLite database in memory, with the few functions the app uses. */
function openDatabase(): SQLiteDatabase {
  const db = new DatabaseSync(':memory:');
  return {
    execAsync: async (sql: string) => db.exec(sql),
    runAsync: async (sql: string, ...values: Value[]) => {
      const { changes, lastInsertRowid } = db.prepare(sql).run(...values);
      return { changes, lastInsertRowId: Number(lastInsertRowid) };
    },
    getFirstAsync: async (sql: string, ...values: Value[]) => db.prepare(sql).get(...values) ?? null,
    getAllAsync: async (sql: string, ...values: Value[]) => db.prepare(sql).all(...values),
    withTransactionAsync: async (work: () => Promise<void>) => {
      db.exec('BEGIN');
      try {
        await work();
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    },
  } as unknown as SQLiteDatabase;
}

const person = (name: string, weight = 1) => ({ name, weight, movedOut: false });
const open = ({ people, expenses, settlements }: House) => whoPaysWhom(people, expenses, settlements);

/** A house with Ali (1), Sara (2) and Omar (3), who has one share like the others. */
async function openHouse(): Promise<SQLiteDatabase> {
  const db = openDatabase();
  await prepareDatabase(db);
  await clearTables(db, TABLES);
  for (const name of ['Ali', 'Sara', 'Omar']) await savePerson(db, person(name));
  const { people } = await loadHouse(db);
  expect(people.map(({ name }) => name)).toEqual(['Ali', 'Sara', 'Omar']);
  return db;
}

const idsOf = async (db: SQLiteDatabase) => (await loadHouse(db)).people.map(({ id }) => id) as [number, number, number];

test('the examples: five settled months, and only this month is open', async () => {
  const db = openDatabase();
  await prepareDatabase(db);
  const house = await loadHouse(db);
  const today = toDay(new Date());
  expect(sumOf(inMonth(house.expenses, monthOf(today)))).toBe(83500);
  expect(open(house)).toEqual([{ from: 2, to: 1, amount: 11675 }, { from: 3, to: 1, amount: 6575 }]);
  expect(new Set(house.expenses.map(({ spentOn }) => monthOf(spentOn))).size).toBe(6);
  expect(house.expenses.every(({ spentOn }) => spentOn <= today)).toBe(true);
  expect(house.onlyExamples).toBe(true);
});

test('version 1 keeps its people, costs and payments, and gets no examples', async () => {
  const db = openDatabase();
  await db.execAsync(`${MIGRATIONS[0]}; PRAGMA user_version = 1`);
  await db.execAsync("INSERT INTO people (name, weight) VALUES ('Zara', 3); INSERT INTO settlements (from_person, to_person, amount, paid_on) VALUES (2, 1, 500, '2026-12-20')");
  await prepareDatabase(db);
  await prepareDatabase(db); // the next start changes nothing
  const house = await loadHouse(db);
  expect(house.people.at(-1)).toMatchObject({ name: 'Zara', weight: 3, movedOut: false, inUse: false });
  expect(house.expenses).toHaveLength(4);
  expect(house.settlements).toHaveLength(1);
  expect(house.onlyExamples).toBe(false);
});

test('changing a cost keeps the weights of its day, and a new sharer gets the weight of today', async () => {
  const db = await openHouse();
  const [ali, sara, omar] = await idsOf(db);
  const rent = { category: 'rent' as const, purpose: 'Rent', amount: 900, paidBy: ali, spentOn: '2027-01-01', sharedBy: [ali, sara] };
  await saveExpense(db, rent);
  for (const [id, name] of [[ali, 'Ali'], [sara, 'Sara'], [omar, 'Omar']] as const) await savePerson(db, person(name, 2), id);
  const { id } = (await loadHouse(db)).expenses[0]!;
  await saveExpense(db, { ...rent, amount: 1200, sharedBy: [ali, omar] }, id);
  expect((await loadHouse(db)).expenses).toMatchObject([{ id, amount: 1200, weights: [{ personId: ali, weight: 1 }, { personId: omar, weight: 2 }] }]);
});

test('a fixed bill comes once a month, for the people who live here, also after deleting and Undo', async () => {
  const db = await openHouse();
  const [ali, sara, omar] = await idsOf(db);
  await savePerson(db, { ...person('Omar'), movedOut: true }, omar);
  await saveBill(db, { category: 'utilities', purpose: 'Internet', amount: 4000, paidBy: ali });
  const bill = (await loadHouse(db)).bills[0]!;
  await addBillToMonth(db, bill, '2027-01-01');
  await addBillToMonth(db, bill, '2027-01-01');
  const { expenses } = await loadHouse(db);
  expect(expenses).toMatchObject([{ fromBill: true, weights: [{ personId: ali }, { personId: sara }] }]);

  const billId = await removeExpense(db, expenses[0]!.id);
  await restoreExpense(db, expenses[0]!, billId);
  await addBillToMonth(db, bill, '2027-01-01');
  const after = await loadHouse(db);
  expect(after.expenses).toMatchObject([{ ...expenses[0]!, id: expect.any(Number) }]);

  await saveBill(db, { ...bill, amount: 5000 }, bill.id);
  expect((await loadHouse(db)).expenses[0]!.amount).toBe(4000); // the month stays as it is
});

test('a fast double tap on "Paid" counts once', async () => {
  const db = await openHouse();
  const [ali, sara, omar] = await idsOf(db);
  await saveExpense(db, { category: 'other', purpose: 'Taxi', amount: 900, paidBy: ali, spentOn: '2027-01-01', sharedBy: [ali, sara, omar] });
  const [payment] = open(await loadHouse(db));
  await pay(db, payment!, '2027-01-02');
  await pay(db, payment!, '2027-01-02');
  const house = await loadHouse(db);
  expect(house.settlements).toHaveLength(1);
  expect(open(house)).toHaveLength(1);
});

test('who is part of a cost cannot be removed, and a name is there once', async () => {
  const db = await openHouse();
  const [ali, sara, omar] = await idsOf(db);
  await saveExpense(db, { category: 'other', purpose: 'Taxi', amount: 900, paidBy: ali, spentOn: '2027-01-01', sharedBy: [sara] });
  await expect(removePerson(db, sara)).rejects.toThrow();
  await expect(savePerson(db, person('sara'))).rejects.toThrow();
  await removePerson(db, omar);
  expect((await loadHouse(db)).people.map(({ name, inUse }) => [name, inUse])).toEqual([['Ali', true], ['Sara', true]]);
});
