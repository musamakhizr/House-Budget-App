# House Budget

Share rent, bills, groceries and surprises fairly in a flat or a family.

<img src="docs/screenshots/house.png" width="240" alt="The month"> <img src="docs/screenshots/budget.png" width="240" alt="Budget and costs">

## What it does

- Show what was spent in a month and what is left in the budget.
- Share a cost by shares.
- Share a cost between only some people.
- Tell who pays whom with as few payments as possible.
- Mark a payment as done.
- Add the fixed bills of a month with one tap.
- Compare rent, bills, groceries and other costs with their budget.
- Move between months.
- Add people, change their shares and remove them.
- Write the month for the WhatsApp group.

**Server:** none, because one person keeps the book for the house and sends the result to the group.

## Run it

You need [Node.js](https://nodejs.org) 22.13 or newer.

```
cd mobile
npm install
npm start
```

Then press `w` for the browser, or scan the QR code with Expo Go on your phone. The phone and the computer must be in the same Wi-Fi.

## Check it

```
cd mobile
npm run check
```

This runs the type check and the unit tests.

## Built with

React Native and Expo SDK 58, TypeScript, and SQLite on the phone.

## Documents

- [Requirements](docs/REQUIREMENTS.md): who it is for, what it must do and how each point is checked
- [Architecture](docs/ARCHITECTURE.md): how the code is built, and why

## Limits

- The four categories are fixed.
- Somebody who moves out stays in the list when old costs have their name. Tap them away in new costs.
- If the phone is lost, the data is lost too. There is no backup yet.
- It was used in a browser. It has not been tried on a real phone yet.

The names and amounts in the app are invented examples.

## License

MIT. You may use, change and share this code, also in paid products, as long as you keep the copyright notice. See [LICENSE](LICENSE).
