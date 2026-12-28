# House Budget: requirements

Version 2.0, 28 December 2026

## 1. Purpose

**Problem.** In a shared home one pays the rent, another the electricity, a third the groceries. At the end of the month nobody knows who owes whom.

**Users.** People who share a flat, and families who share their costs.

**Goal.** Every cost is shared fairly, the budget is visible, and few payments make everyone even.

## 2. User stories

- As a flatmate with the big room I pay two shares, and the others one.
- As the person who keeps the book I add rent and internet with one tap each month.
- As a flatmate who moves out I still see what is open, but share nothing new.
- As a family we see in the middle of the month how much is left for groceries.

## 3. Functional requirements

| No. | The app must | It is right when | Checked by |
|---|---|---|---|
| FR-1 | Show what was spent in a month and what is left in the budget. | Rs 83,500 spent and Rs 28,500 left in the example. Above the budget it says so. | Unit test and browser check |
| FR-2 | Share a cost by shares. | With shares 2, 1 and 1 a rent of Rs 60,000 becomes 30,000, 15,000 and 15,000. The form shows the part of each person before saving. | Unit test and browser check |
| FR-3 | Share a cost between only some people. | People can be tapped away. At least one must stay. | Unit test and browser check |
| FR-4 | Tell who pays whom with as few payments as possible. | The sums count all months, so nothing is lost when a month ends. | Unit test and browser check |
| FR-5 | Show how each sum comes about. | Share, paid, and what was given back or got back stand next to the result. | Unit test and browser check |
| FR-6 | Mark a payment as done, or write down a part. | A fast double tap counts once. A payment can be taken back, with Undo. | Unit test and browser check |
| FR-7 | Add the fixed bills of a month with one tap. | Each bill comes only once in a month. The database guards this. | Unit test and browser check |
| FR-8 | Compare rent, bills, groceries and other costs with their budget. | A bar shows how much is used. Above the budget it is red, and the numbers stand next to it. | Browser check |
| FR-9 | Move between months. | Every month has its own costs. | Browser check |
| FR-10 | Change or delete a cost. | Who shared it before keeps the shares of that day. A deleted cost comes back with Undo. | Unit test and browser check |
| FR-11 | Add people, change their shares and remove them. | Old costs keep their shares. Each name is there once. Somebody who is part of a cost cannot be removed. | Unit test and browser check |
| FR-12 | Let somebody move out. | New costs leave them out. What is still open stays. Who pays a fixed bill must hand it over first. | Unit test and browser check |
| FR-13 | Write the month for the WhatsApp group, or ask one person. | It has the sums and who pays whom. | Unit test for the text; browser check for the link. Not checked with WhatsApp on a phone yet |
| FR-14 | Compare six months. | A chart for all costs or one category, the average of the months before, the parts of this month, and who laid out the money. | Unit test and browser check |
| FR-15 | Find a cost of any month. | By what it was for, or by who paid. | Unit test and browser check |
| FR-16 | Welcome a new person, who starts empty or with examples. | “Start” deletes the examples of a new installation, and never the data of somebody who updates from version 1. | Unit test with a database of version 1, and browser check |
| FR-17 | Save, delete and restore all data. | After deleting and restoring, everything is the same. A backup of another app is refused. | Browser check |

“Unit test” means the tests in this repository. “Browser check” means a script that used the web version like a person. None of the points has been checked on a real phone yet.

## 4. Rules

- Amounts are whole rupees. The shares of a cost always add up to it.
- A rupee that cannot be divided goes to the person who lost most by rounding.
- A change of shares counts for new costs only. When an old cost is changed, the people in it keep their old shares.
- Everybody who has not moved out shares a fixed bill.
- The average in the chart leaves out the current month and months without costs.
- For up to 14 people with an open balance the number of payments is the lowest possible. Above that it is low, but not proven.

## 5. Data

| Table | Content |
|---|---|
| people | id, name (once), weight from 1 to 9, moved_out |
| fixed_bills | id, category, purpose, amount, paid_by |
| expenses | id, category, purpose, amount, paid_by, spent_on, fixed_bill_id (once a month) |
| expense_shares | expense_id, person_id, weight as it was on that day |
| settlements | id, from_person, to_person, amount, paid_on |
| budgets | category, amount |
| welcome | One row: whether the app holds only the invented examples of a new installation |

The welcome pages offer six invented months to look around. “Start” removes them.

## 6. Quality requirements

| Topic | Requirement |
|---|---|
| Offline | Everything works without internet. Only WhatsApp itself needs it. |
| Data | The data stays on the phone. The app sends nothing anywhere by itself. |
| Safe saving | Changes are saved one after another, in the order they were made. If saving fails, a message says so. |
| Backup | All data can be saved as a file, deleted, and restored. A wrong file changes nothing. |
| Light and dark | Follows the phone, or the choice in the settings. Text has a contrast of at least 4.5 to 1 in both. |
| Motion | Short, and less of it when the phone asks for less motion. |
| Small screens | Works from 360 points wide, without scrolling sideways. |
| Accessibility | Every button and field has a spoken name. State is never shown by colour alone where a mistake would matter. |
| Language | Short, plain English. Amounts in rupees. |
| Platforms | Android 7 or newer, iOS 16.4 or newer, and current browsers. |

## 7. Not part of version 2

- One book on several phones at the same time
- Photos of bills
- More categories
- Paying through the app

## 8. Known limits

- The four categories are fixed.
- One person writes everything down. The others get the month as a message.
- A fixed bill is added by hand each month. The app reminds of it, but adds nothing by itself.
- The backup is a file that the person saves. Nothing is copied to a server automatically.
