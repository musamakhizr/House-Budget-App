# House Budget: architecture

## Overview

One app on one phone. There is no server.

```
mobile/
  src/app/           the pages and tabs (Expo Router), one short file for each address
  src/brand.ts       name and colours of the app
  src/store.ts       the data for all screens, and one queue for changes
  src/domain/        shares, balances, settling and the message: plain functions with tests
  src/data/          reads and writes the database
  src/features/      the screens and their parts
  src/kit/           colours, motion and components, the same in all my apps
```

The parts depend on each other in one direction:

```
features  ->  data  ->  domain
```

`domain` knows nothing about screens, storage or React. So the sums can be tested in milliseconds, and the look can change without touching a rule.

## Decisions

### Every cost keeps a copy of the shares

When the rooms change, old months must not change with them. So the weight is saved with each cost. Changing the amount of an old cost does not touch these weights either.

### Fewest payments

People are split into as many groups as possible whose balances add up to zero. A group of n people needs n − 1 payments, so more groups mean fewer payments.

### One fixed bill for each month, by the database

A unique index on bill and month makes a second tap harmless, whatever the screen does.

### Balances run over all months

A monthly result would forget what was not paid. Payments are entries of their own and can be taken back. A fast double tap counts once, because the payment is looked up again before it is saved.

### Moving out is a mark, not a deletion

A person who is part of old costs cannot be deleted, or the sums of old months would be wrong. The mark keeps them out of new costs and fixed bills, and their open balance stays.

### “Start” keeps what version 1 has saved

Version 1 had no welcome pages. “Start” deletes only when a flag says that the app holds the invented examples of a new installation. An old database gets no examples and no flag.

### SQLite on the phone, and a queue for writes

The database enforces its own limits with CHECK, UNIQUE and foreign keys, so wrong data cannot get in. The tests of `src/data` run the same SQL on a real SQLite database in memory, also the step from version 1. The store runs one change after another. If one fails, a message says so and the screen shows what is really saved.

### One kit for all screens

`src/kit` has the colours, motion, buttons, sheets, charts, the welcome pages and the settings. It is developed in a project of its own and copied into the app, so this repository works alone. Nothing in the kit knows this app: colours come from `src/brand.ts`. Every pair of text and background colour is tested for a contrast of 4.5 to 1, in the light and the dark theme.

### Motion explains, it does not decorate

A sheet follows the finger, a new row fades in, a bar grows to its value. Movement runs on the UI thread with Reanimated and takes about a quarter of a second. When the phone asks for less motion, there is less motion.

### A backup is a plain file

The settings can save all tables as one JSON file and bring them back. The file names the app and the version of the database. A file of another app or of a newer version is refused before anything is changed, and restoring is one transaction: everything or nothing.

## Changing the database

Add a new entry to `MIGRATIONS` in `src/data/database.ts`. Never edit an entry that people already have on their phones. The app runs the missing ones at the next start, each in one transaction.
