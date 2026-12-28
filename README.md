# House Budget

Share rent, bills, groceries and surprises fairly in a flat or a family.

<img src="docs/screenshots/month.png" width="200" alt="The month: what is left, and the budget"> <img src="docs/screenshots/settle.png" width="200" alt="Who pays whom"> <img src="docs/screenshots/cost.png" width="200" alt="A cost that not everybody shares"> <img src="docs/screenshots/charts.png" width="200" alt="Costs of six months">

<img src="docs/screenshots/welcome.png" width="200" alt="Welcome"> <img src="docs/screenshots/house.png" width="200" alt="People and fixed bills"> <img src="docs/screenshots/month-dark.png" width="200" alt="The month in the dark theme">

## How it works

```mermaid
flowchart TD
    A["Add the people and their shares"] --> B["Set a budget for the month"]
    B --> C{"Are fixed bills missing in this month?"}
    C -->|"Yes"| D["Add them with one tap"]
    C -->|"No"| E["Add a cost, who paid and who shares it"]
    D --> F["Save the cost with the shares of that day"]
    E --> F
    F --> G["What is left to spend, for each category"]
    F --> H["Charts of six months"]
    F --> I["Add up all months for each person"]
    I --> J{"Is anything open?"}
    J -->|"No"| K["Everyone is even"]
    J -->|"Yes"| L["Show who pays whom"]
    L --> M["Tick off a payment or write down a part"]
    M --> I
```

Every cost keeps the shares of its day, so a new room or a new person never changes an old month.

## What it does

- Show at one look what is left to spend in a month, and how much of each budget is used.
- Share a cost by shares: a big room can pay twice as much.
- Share a cost between only some people.
- Add rent, internet and other fixed bills to a month with one tap.
- Tell who pays whom, with as few payments as possible, and show how each sum comes about.
- Tick off a payment, or write down a part of it.
- Send the month to the WhatsApp group, or a friendly question to one person.
- Compare the last six months, for all costs or one category.
- Find any cost of any month.
- Let somebody move out without changing old months.
- Save a backup and restore it. Light and dark theme.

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

React Native and Expo SDK 58, TypeScript, Expo Router, Reanimated, Gesture Handler, and SQLite on the phone.

## Documents

- [Requirements](docs/REQUIREMENTS.md): who it is for, what it must do and how each point is checked
- [Architecture](docs/ARCHITECTURE.md): how the code is built, and why
- [Privacy](docs/PRIVACY.md): what is saved, and where
- [Changes](CHANGELOG.md): what is new in each version

## Limits

- The four categories are fixed.
- One person writes everything down. The others get the month as a message.
- The data is only on the phone. Save a backup in the settings now and then.
- It was used in a browser. It has not been tried on a real phone yet.

The names and amounts in the app are invented examples.

## License

MIT. You may use, change and share this code, also in paid products, as long as you keep the copyright notice. See [LICENSE](LICENSE).
