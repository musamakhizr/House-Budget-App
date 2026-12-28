import type { SQLiteDatabase } from 'expo-sqlite';

import { migrate } from '../kit/data/database';
import { addExamples } from './examples';

export const DATABASE_NAME = 'house-budget.db';

/**
 * Each entry moves the database one version up. Never edit an entry that has shipped: add a new one.
 */
export const MIGRATIONS = [
  `CREATE TABLE people (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL COLLATE NOCASE UNIQUE,
     weight INTEGER NOT NULL CHECK (weight BETWEEN 1 AND 9)
   );

   -- Costs that come every month with the same amount.
   CREATE TABLE fixed_bills (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     category TEXT NOT NULL CHECK (category IN ('rent', 'utilities', 'groceries', 'other')),
     purpose TEXT NOT NULL,
     amount INTEGER NOT NULL CHECK (amount > 0),
     paid_by INTEGER NOT NULL REFERENCES people (id)
   );

   CREATE TABLE expenses (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     category TEXT NOT NULL CHECK (category IN ('rent', 'utilities', 'groceries', 'other')),
     purpose TEXT NOT NULL,
     amount INTEGER NOT NULL CHECK (amount > 0),
     paid_by INTEGER NOT NULL REFERENCES people (id),
     spent_on TEXT NOT NULL,
     fixed_bill_id INTEGER REFERENCES fixed_bills (id) ON DELETE SET NULL
   );
   -- A fixed bill is added only once in each month.
   CREATE UNIQUE INDEX one_bill_each_month ON expenses (fixed_bill_id, substr(spent_on, 1, 7)) WHERE fixed_bill_id IS NOT NULL;

   -- Who shares a cost. The weight is a copy, so a change later does not rewrite old months.
   CREATE TABLE expense_shares (
     expense_id INTEGER NOT NULL REFERENCES expenses (id) ON DELETE CASCADE,
     person_id INTEGER NOT NULL REFERENCES people (id),
     weight INTEGER NOT NULL CHECK (weight > 0),
     PRIMARY KEY (expense_id, person_id)
   );

   CREATE TABLE settlements (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     from_person INTEGER NOT NULL REFERENCES people (id),
     to_person INTEGER NOT NULL REFERENCES people (id),
     amount INTEGER NOT NULL CHECK (amount > 0),
     paid_on TEXT NOT NULL,
     CHECK (from_person <> to_person)
   );

   CREATE TABLE budgets (
     category TEXT PRIMARY KEY CHECK (category IN ('rent', 'utilities', 'groceries', 'other')),
     amount INTEGER NOT NULL CHECK (amount >= 0)
   );

   -- Invented examples, so the first screen is not empty.
   INSERT INTO people (name, weight) VALUES ('Bilal', 2), ('Sana', 1), ('Hamza', 1);
   INSERT INTO budgets VALUES ('rent', 60000), ('utilities', 14000), ('groceries', 30000), ('other', 8000);
   INSERT INTO fixed_bills (category, purpose, amount, paid_by) VALUES ('rent', 'Rent', 60000, 1), ('utilities', 'Internet', 4000, 2);
   INSERT INTO expenses (category, purpose, amount, paid_by, spent_on, fixed_bill_id) VALUES
     ('rent', 'Rent', 60000, 1, date('now', 'localtime', 'start of month'), 1),
     ('utilities', 'Electricity', 12500, 3, date('now', 'localtime', 'start of month'), NULL),
     ('groceries', 'Rice, oil and flour', 9200, 2, date('now', 'localtime', 'start of month'), NULL),
     ('other', 'Tap repair', 1800, 3, date('now', 'localtime', 'start of month'), NULL);
   INSERT INTO expense_shares (expense_id, person_id, weight)
     SELECT expenses.id, people.id, people.weight FROM expenses CROSS JOIN people;`,

  `-- Who has moved out stays for the old costs, and shares nothing new.
   ALTER TABLE people ADD COLUMN moved_out INTEGER NOT NULL DEFAULT 0 CHECK (moved_out IN (0, 1));

   -- examples: 1 while a new installation holds invented examples. Only these may "Start" on the welcome pages delete.
   CREATE TABLE welcome (id INTEGER PRIMARY KEY CHECK (id = 1), examples INTEGER NOT NULL CHECK (examples IN (0, 1)));
   INSERT INTO welcome VALUES (1, 0);`,
];

/** Everything the person has written, parents before children. */
export const TABLES = ['people', 'fixed_bills', 'expenses', 'expense_shares', 'settlements', 'budgets'];

export async function prepareDatabase(db: SQLiteDatabase): Promise<void> {
  const before = (await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version'))?.user_version ?? 0;
  await migrate(db, MIGRATIONS);
  // Only a new installation gets examples. Whoever used version 1 keeps exactly what they had.
  if (before === 0) {
    await addExamples(db, new Date());
    await db.execAsync('UPDATE welcome SET examples = 1');
  }
}
