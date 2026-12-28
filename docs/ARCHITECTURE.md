# House Budget: architecture

## Overview

One app on one phone. There is no server.

```
mobile/
  App.tsx            fonts, database and first screen
  src/domain/        shares, balances, settling and the message: plain functions with tests
  src/data/          reads and writes the database
  src/features/      the screens and their parts
  src/ui/            buttons, fields and cards in the look of the app
```

The parts depend on each other in one direction:

```
features  ->  data  ->  domain
```

`domain` knows nothing about screens, storage or React. So the sums can be tested in milliseconds, and the look can change without touching a rule.

## Decisions

### Every cost keeps a copy of the shares

When the rooms change, old months must not change with them. So the weight is saved with each cost.

### Fewest payments

People are split into as many groups as possible whose balances add up to zero. A group of n people needs n − 1 payments, so more groups mean fewer payments.

### One fixed bill for each month, by the database

A unique index on bill and month makes a second tap harmless, whatever the screen does.

### Balances run over all months

A monthly result would forget what was not paid. Payments are entries of their own and can be taken back. A fast double tap counts once, because the payment is looked up again before it is saved.

### SQLite on the phone, and a queue for writes

The database enforces its own limits with CHECK, UNIQUE and foreign keys, so wrong data cannot get in. `useWriteQueue` runs one write after another and keeps a failure for the screen to show.

### The look is part of the app

The files in `src/ui` are small and belong to this app alone. A shared library would tie projects together that have nothing else in common.

## Changing the database

Add a new entry to `MIGRATIONS` in `src/data/database.ts`. Never edit an entry that people already have on their phones. The app runs the missing ones at the next start, each in one transaction.
