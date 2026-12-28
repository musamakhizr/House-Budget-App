# House Budget: requirements

Version 1.0, 27 December 2026

## 1. Purpose

**Problem.** In a shared home one pays the rent, another the electricity, a third the groceries. At the end of the month nobody knows who owes whom.

**Users.** People who share a flat, and families who share their costs.

**Goal.** Every cost is shared fairly, the budget is visible, and few payments make everyone even.

## 2. User stories

- As a flatmate with the big room I pay two shares, and the others one.
- As the person who keeps the book I add rent and internet with one tap each month.
- As a family we see in the middle of the month how much is left for groceries.

## 3. Functional requirements

| No. | The app must | It is right when | Checked by |
|---|---|---|---|
| FR-1 | Show what was spent in a month and what is left in the budget. | Rs 83,500 spent and Rs 28,500 left in the example. | Unit test and browser check |
| FR-2 | Share a cost by shares. | With shares 2, 1 and 1 a rent of Rs 60,000 becomes 30,000, 15,000 and 15,000. | Unit test and browser check |
| FR-3 | Share a cost between only some people. | People can be tapped away. At least one must stay. | Unit test and browser check |
| FR-4 | Tell who pays whom with as few payments as possible. | The sums count all months, so nothing is lost when a month ends. | Unit test and browser check |
| FR-5 | Mark a payment as done. | Both are even at once. A wrong one can be removed. | Unit test and browser check |
| FR-6 | Add the fixed bills of a month with one tap. | Each bill comes only once in a month. The database guards this. | Browser check |
| FR-7 | Compare rent, bills, groceries and other costs with their budget. | A bar shows how much is used. Above the budget it is red, and the numbers stand next to it. | Browser check |
| FR-8 | Move between months. | Every month has its own costs. | Browser check |
| FR-9 | Add people, change their shares and remove them. | Old costs keep their shares. Somebody who is part of a cost cannot be removed. | Unit test and browser check |
| FR-10 | Write the month for the WhatsApp group. | It has the sums and who pays whom. | Unit test and browser check |

“Unit test” means the tests in this repository. “Browser check” means a script that used the web version like a person. None of the points has been checked on a real phone yet.

## 4. Rules

- Amounts are whole rupees. The shares of a cost always add up to it.
- A rupee that cannot be divided goes to the person who lost most by rounding.
- A change of shares counts for new costs only.
- For up to 14 people with an open balance the number of payments is the lowest possible. Above that it is low, but not proven.

## 5. Data

| Table | Content |
|---|---|
| people | id, name (once), weight from 1 to 9 |
| fixed_bills | id, category, purpose, amount, paid_by |
| expenses | id, category, purpose, amount, paid_by, spent_on, fixed_bill_id (once a month) |
| expense_shares | expense_id, person_id, weight as it was on that day |
| settlements | id, from_person, to_person, amount, paid_on |
| budgets | category, amount |

The first start adds a few invented examples, so the screen is not empty.

## 6. Quality requirements

| Topic | Requirement |
|---|---|
| Offline | Everything works without internet. Only WhatsApp itself needs it. |
| Data | The data stays on the phone. The app sends nothing anywhere by itself. |
| Safe saving | Changes are saved one after another, in the order they were made. If saving fails, a red message says so. |
| Small screens | Works from 360 points wide, without scrolling sideways. |
| Accessibility | Every button and field has a spoken name. State is never shown by colour alone where a mistake would matter. |
| Language | Short, plain English. Amounts in rupees. |
| Platforms | Android 7 or newer, iOS 16.4 or newer, and current browsers. |

## 7. Not part of version 1

- One book on several phones at the same time
- Photos of bills
- More categories
- Paying through the app

## 8. Known limits

- The four categories are fixed.
- Somebody who moves out stays in the list when old costs have their name. Tap them away in new costs.
- If the phone is lost, the data is lost too. There is no backup yet.
