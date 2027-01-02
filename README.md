<p align="center">
  <img src="docs/banner.png" alt="Nomad Expenses by NomadWealth. Every currency on the road. One clear total in euro." />
</p>

<h1 align="center">Nomad Expenses</h1>

<p align="center">
  <img src="public/nomadwealth-mark.png" alt="" width="16" height="16" />
  by <a href="https://www.nomadwealth.app/expenses"><strong>NomadWealth</strong></a>
</p>

<p align="center">
  <strong>Every currency on the road. One clear total in yours.</strong>
</p>

<p align="center">
  A small mobile-first web app for long trips across many countries.<br />
  Log an expense in a few taps in whatever currency you paid, then see what the whole trip cost<br />
  by category, by month, by country and by trip leg.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white" alt="TypeScript 5" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06b6d4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/PostgreSQL-Neon-4169e1?logo=postgresql&logoColor=white" alt="PostgreSQL on Neon" />
  <img src="https://img.shields.io/badge/Version-0.1.0-d97706" alt="Version 0.1.0" />
</p>

<p align="center">
  <a href="https://expenses.nomadwealth.app/app/signup"><strong>Use it hosted for €12 once, founder price</strong></a> ·
  <a href="https://www.nomadwealth.app/expenses">Product page</a>
</p>

<p align="center">
  <a href="https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcostibotez%2Fnomad-expense-tracker&project-name=nomad-expenses&repository-name=nomad-expenses&env=APP_PASSWORD&envDescription=The%20password%20you%20type%20to%20open%20the%20app.%20Choose%20a%20long%20one.&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%7D%5D"><img src="https://vercel.com/button" alt="Deploy with Vercel" /></a>
</p>

<p align="center">
  <a href="#-quick-start-under-5-minutes">Quick start</a> ·
  <a href="#what-the-app-includes">Features</a> ·
  <a href="#screenshots">Screenshots</a> ·
  <a href="#the-itinerary">Itinerary</a> ·
  <a href="#roadmap">Roadmap</a> ·
  <a href="#development">Development</a>
</p>

<p align="center">
  Author: <a href="https://www.nomad-developer.co.uk/">Costin Botez</a> (<a href="https://www.instagram.com/costinbotez/">@costinbotez</a>) ·
  <a href="https://www.nomad-developer.co.uk/">Portfolio</a> ·
  <a href="https://www.instagram.com/costinbotez/">Instagram</a> ·
  <a href="https://github.com/costibotez">GitHub</a>
</p>

---

## Part of NomadWealth

Nomad Expenses is the travel spending app in the [NomadWealth](https://www.nomadwealth.app) family. NomadWealth is a self hosted cockpit for your whole net worth. Nomad Expenses is the small app you open ten times a day on the road. Both follow the same rule: the app runs on your own Vercel, the data lives in your own database and nobody else can see it.

Two ways to use it, the same way the [Macros](https://macrosapp.site) app does it:

- **Hosted**, at [expenses.nomadwealth.app](https://expenses.nomadwealth.app): a one-time payment of €19, or €12 for the first 100 accounts, and nothing to set up. No subscription, every update included and 14 days to ask for your money back.
- **Self-hosted**, for free: deploy it to your own Vercel and Neon with the button above. It needs no license key.

## Why Nomad Expenses exists

Nine months on the road through nine countries means nine currencies. Every one of them makes the same question harder: *"what has this trip actually cost so far?"* Nomad Expenses answers it from data you enter in seconds:

- You pay 320 baht for dinner in Chiang Mai. You type the amount, tap **Food** and save. The app already knows you are in Thailand, already picked baht and already converted it to your home currency at the rate for that day.
- Months later in Almaty you open the overview and see flights, accommodation, food and everything else as totals in your home currency, for the whole trip or for a single country.

## What the app includes

### ➕ Fast expense entry
- Amount, category and save. Three taps for a typical expense
- The **trip leg and currency follow the date**: an expense dated 5 December picks Thailand and Thai baht on its own
- Any expense can use another currency, because flights and bookings are often charged in euro or dollars
- Nine categories: flights, accommodation, food, local transport, activities, visas and insurance, shopping, health and other
- A live preview in your home currency while you type, plus the five most recent expenses under the form
- **Repeat in one tap**: each recent expense has a repeat button that adds it again dated today, with the leg and rate for the new day. An **Undo** link covers a slip of the thumb
- **Swipe to delete**: swipe an expense to the left in the list to uncover a delete button. The swipe alone removes nothing

### 🎟️ Vouchers for refunded bookings
- A cancelled flight refunded as a voucher is added under **Trip → Vouchers** with its value, currency, issuer and expiry date
- The voucher counts as money back: it lowers the totals of the category and leg you pick, and shows in the list as a refund
- When you book with it, log the booking as usual and choose the voucher under **Paid with a voucher**. The booking counts as spending in full and the voucher balance goes down, so nothing is counted twice
- Each voucher shows what is left, how much was used and when it expires. Vouchers that expire within 30 days are flagged
- The spreadsheet export marks refunds and the voucher amount each booking used

### 🔑 Deposits you get back
- A deposit for a room or a rented motorbike is added under **Trip → Deposits** with who holds it, its amount and the day you should get it back. After saving an accommodation or transport expense, **Add its deposit** opens the form already filled in
- It counts as spending while someone else holds it. At check out tap **Got it back** and it leaves your totals
- Got back less than you paid? Enter what you received and the part they kept stays as spending
- Deposits still held are listed first, and the ones due back are flagged
- The spreadsheet export marks deposits, what was paid and the day they came back

### 💱 Currency conversion that never drifts
- **Your home currency**: pick the currency you think in during setup, such as euro, pound, dollar or yen. Every total, chart, share link and export uses it
- Change it later on the Trip screen and every expense and voucher is converted at the rate of its own day. If a rate cannot be found for any day, nothing changes
- Pay in any of the world's currencies. Each country suggests its own currency when you add a trip leg
- The exchange rate is looked up **for the day of the expense** and saved with it, so old totals never shift when rates move
- Three free rate sources are tried in turn and none of them needs a key
- No signal or no rate? Type your own rate. You can switch back to the looked-up one at any time

### 🧾 Expense list
- Grouped by day with a total for each day
- Filter by category and by country
- Tap any expense to edit or delete it
- Each row shows both the amount you paid and its value in your home currency

### 💳 Overview in a card layout
- A **silver card for the whole trip and one for each country**, each showing its local currency. Swipe between them and every number below follows the card in front
- Round shortcuts under the card to add an expense, open the list, export or share
- **Spent so far** with the cost per day and a progress bar for the days of the trip or the country
- **By category**: a segmented bar plus a list with the amount and share of each category
- **By month**: spending over time
- **By country** and **by trip leg**, with a cost per day for each leg
- Light and dark mode follow your phone setting

### 🗺️ Editable itinerary
- A new install starts empty. A short walkthrough on first sign in asks for your name and your first leg, and every step can be skipped. The sample trip below is one tap away if you only want to look around
- Tap a leg to change its **country, places, dates or default currency** when your plans move
- **Add a leg** for a new country. Every country has its flag, and the currency is suggested for you from more than 160
- **Delete a leg** you no longer need. Its expenses stay and show as not tied to a leg
- **Drag a leg** up or down to change the order. Use its handle, or press and hold the leg. Every leg keeps its number of days and the dates follow the new order
- The current leg is highlighted and every leg shows what it has cost so far

### 📤 Spreadsheet export
- One file with every expense: date, country, places, category, note, amount paid, currency, rate and amount in your home currency
- Opens directly in Excel, Numbers and Google Sheets

### 🔗 Read-only share links
- Create a unique link on the **Trip** screen and send it to family or friends
- The link opens the trip totals and charts **without a password** and without any way to add or change data
- It shows totals only. Single expenses, notes and the export stay private
- Create as many links as you like and switch any of them off at any time

### 🔒 Private by design
- **One password** protects every page and every data route. The only exception is a share link you created yourself
- Your data lives in your own Postgres database and nowhere else
- No analytics inside the app or in self-hosted copies, no trackers and no third party accounts. The only outside requests are the exchange rate lookups, which carry a currency and a date and nothing about you
- Search engines can index the public landing page; the tracker and share views request no indexing
- The NomadWealth links in the app are plain links. Nothing is sent to NomadWealth unless you tap one

### 📱 Feels like an app
- Add it to your phone home screen and it opens full screen with its own icon
- Large touch targets and a floating navigation bar made for one-handed use
- A monochrome card design with line icons, built to look at home next to a banking app
- One accent: the NomadWealth orange marks the main button, the current trip leg and the progress bar. Amounts are set in Geist Mono

### 📶 Works offline
- Open the app once while online and the Add screen keeps working without a connection, in the Fann Mountains or on a long flight
- An expense logged offline is kept on the phone and listed under **Waiting to sync**. A pill above the navigation shows how many are waiting
- Once the connection returns they are sent on their own, oldest first. An expense sent twice is still saved once
- Leave the rate empty offline and it is looked up for the expense's own date when it syncs. A typed rate is kept as it is
- Overview, Expenses and Trip show the last copy you opened. Editing a saved expense needs a connection
- Signing out clears the saved screens from the phone

## ⚡ Quick start (under 5 minutes)

The fast way: press [Deploy with Vercel](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fcostibotez%2Fnomad-expense-tracker&project-name=nomad-expenses&repository-name=nomad-expenses&env=APP_PASSWORD&envDescription=The%20password%20you%20type%20to%20open%20the%20app.%20Choose%20a%20long%20one.&stores=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22neon%22%2C%22productSlug%22%3A%22neon%22%7D%5D). Vercel copies the repository, adds a Neon Postgres database and asks for `APP_PASSWORD`. Then continue at step 5.

The manual way:

1. Import this repository as a new project on [Vercel](https://vercel.com/new).
2. In the project, open **Storage** and add a **Neon Postgres** database. This sets `DATABASE_URL` for you.
3. In **Settings → Environment Variables**, add `APP_PASSWORD` with a long password of your choice.
4. Deploy. The build creates the tables. Your first sign in opens a short walkthrough: your name, then your first trip leg. Each step has a skip link.
5. Open the site on your phone, sign in and choose **Add to Home Screen**.

## The itinerary

| Dates | Country | Places | Currency |
|---|---|---|---|
| December 2026 | 🇹🇭 Thailand | Chiang Mai | Thai baht |
| January 2027 | 🇹🇭 Thailand | Chiang Mai | Thai baht |
| 1 to 14 February 2027 | 🇻🇳 Vietnam | Da Nang / Hoi An | Vietnamese dong |
| 15 to 28 February 2027 | 🇻🇳 Vietnam | Ho Chi Minh City | Vietnamese dong |
| March 2027 | 🇯🇵 Japan | Tokyo / Kyoto / Osaka | Japanese yen |
| 1 to 7 April 2027 | 🇨🇳 China | Beijing | Chinese yuan |
| 8 to 13 April 2027 | 🇨🇳 China | Zhangjiajie (Avatar Mountains) | Chinese yuan |
| 14 to 19 April 2027 | 🇨🇳 China | Xi'an | Chinese yuan |
| 20 to 30 April 2027 | 🇨🇳 China | Urumqi / Turpan | Chinese yuan |
| 1 to 20 May 2027 | 🇺🇿 Uzbekistan | Tashkent / Samarkand / Bukhara / Khiva | Uzbek som |
| 21 May to 10 June 2027 | 🇹🇯 Tajikistan | Dushanbe / Fann Mountains / Iskanderkul | Tajik somoni |
| 11 June to 10 July 2027 | 🇰🇬 Kyrgyzstan | Bishkek / Issyk-Kul / Karakol / Song-Kul | Kyrgyz som |
| 11 July to 11 August 2027 | 🇰🇿 Kazakhstan | Almaty / Charyn Canyon / Kolsai Lakes / Astana | Kazakh tenge |
| 12 August 2027 | 🇷🇴 Romania | Bucharest (Return Home) | Romanian leu |

This is the sample trip. It is never loaded on its own. The walkthrough offers it as **Look around with a sample trip**, and it lives in `lib/sample-trip.json`. Your own legs are added, changed and deleted on the **Trip** screen.

## Roadmap

- Budgets per leg and per category with the remaining amount
- Receipt photos attached to an expense

## Screenshots

The amounts below are sample data.

| Overview | One country | Categories and months |
|---|---|---|
| ![Overview: the whole trip card, round shortcuts and the amount spent so far](docs/screenshots/dashboard.png) | ![Overview after swiping to the Japan card](docs/screenshots/dashboard-country.png) | ![Segmented category bar, category list and spending by month](docs/screenshots/dashboard-breakdown.png) |

| Add expense | Expenses | Trip |
|---|---|---|
| ![Add expense: large amount, currency, round category buttons and the rate for the day](docs/screenshots/add.png) | ![Expenses: total, filters and a list grouped by day](docs/screenshots/expenses.png) | ![Trip: the next leg on a card and every leg below it](docs/screenshots/trip.png) |

| Sign in | Share view | Dark mode |
|---|---|---|
| ![Sign in screen with the trip card](docs/screenshots/login.png) | ![Share view: the read-only totals page behind a share link](docs/screenshots/share.png) | ![Overview in dark mode](docs/screenshots/dashboard-dark.png) |

| Repeat an expense |
|---|
| <img src="docs/screenshots/repeat.png" width="280" alt="Add expense, lower half: recent expenses with a repeat button on each row and the Added again message with Undo" /> |

## Development

- Next.js 16 with the App Router, React 19, TypeScript and Tailwind CSS 4. Data access uses Drizzle on Postgres. Icons come from Lucide.
- **Run it locally:** copy `.env.example` to `.env.local`, fill in both values, then:

```bash
npm install
npm run db:migrate
npm run dev
```

- **Migrations run before every build.** `npm run build` first runs `scripts/migrate.mjs`, which applies the files in `drizzle/`. A fresh deployment needs no manual database step.
- **Changing the schema:** edit `lib/db/schema.ts`, run `npm run db:generate` and commit the new file in `drizzle/`.
- **Charts are plain HTML and CSS.** There is no chart library to load on a slow connection.
- **Exchange rates** come from the fawazahmed0 currency data set, first through jsDelivr and then through Cloudflare Pages, with open.er-api.com as the last fallback. See `lib/rates.ts`.

```
proxy.ts               Sign-in gate for the tracker and data routes
app/
  page.tsx             Public landing page
  app/(shell)/         Add, Expenses, Overview and Trip screens
  share/[token]/       Public read-only totals behind a share link
  app/login/           Sign-in page: email and password, or the one APP_PASSWORD
  app/signup/          Paid signup: Stripe Payment Link, then choose a password
  app/setup/           First run walkthrough: your name and your first trip leg
  api/rate/            Rate lookup used by the expense form
  api/export/          Spreadsheet export
  actions.ts           Server actions: sign in, accounts, expenses, legs and share links
components/            Card layout pieces, card carousel, expense form, overview, charts, navigation
lib/
  routes.ts            Shared tracker routes
  db/                  Drizzle schema and database client
  rates.ts             Exchange rate lookup with three sources
  constants.ts         Categories and currencies
  format.ts            Money and date formatting
  sample-trip.json     The sample trip offered in the walkthrough
  brand.ts             Product names and the link to NomadWealth
  auth.ts              Signed session cookies and the two modes
  session.ts           requireUser(): the signed-in account, for every page and action
  password.ts          scrypt password hashing
  stripe.ts            Confirms a Checkout session with Stripe
  billing.ts           The price and the buy link
scripts/
  migrate.mjs          Migrations
drizzle/               Generated SQL migrations
docs/                  Banner and screenshots for this page
```

Environment variables:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. The Neon integration on Vercel sets it |
| `DATABASE_URL_UNPOOLED` | Optional direct connection, preferred for migrations when present |
| `SITE_URL` | Optional. The public address used in the sitemap, such as `https://expenses.nomadwealth.app`. On Vercel the production domain is used without it |
| `APP_PASSWORD` | The password you type to open the app. Changing it signs every device out |
| `ACCOUNTS` | Leave unset for a personal copy. `1` turns on accounts with email and password, for the hosted service, see below |
| `SESSION_SECRET` | Accounts only, required. A random string of at least 32 characters that signs sign-in cookies. Optional on a personal copy |
| `STRIPE_SECRET_KEY` | Accounts only. A Stripe secret or restricted key that can read Checkout sessions and Payment Links |
| `STRIPE_PAYMENT_LINK_URL` | Accounts only. The Payment Link at the full price |
| `STRIPE_FOUNDER_LINK_URL` | Optional. The Payment Link at the founder price, used until the founder spots are gone |
| `STRIPE_PAYMENT_LINK_ID` | Optional. The id (`plink_...`) of the full price link. When either id is set, only purchases through the listed links open an account |
| `STRIPE_FOUNDER_LINK_ID` | Optional. The id of the founder price link |
| `STRIPE_WEBHOOK_SECRET` | Optional. The signing secret of the refund webhook, see below. Without it the webhook does not exist |
| `CHECKOUT_LOCAL_CURRENCY` | Optional. `1` adds "Shown in your own currency at checkout" under the price. Set it only once Adaptive Pricing is on in Stripe |
| `PRICES_INCLUDE_TAX` | Optional. `1` adds "Any sales tax included" under the price. Set it only once Stripe Tax collects tax inside the price |
| `FOUNDER_SPOTS` | Optional. How many accounts get the founder price. Default `100` |
| `SIGNUP_CODE` | Optional. A code that opens an account without paying, for people you invite |
| `PRICE_LABEL` | Optional. The full price shown on the site. Default `€19` |
| `FOUNDER_PRICE_LABEL` | Optional. The founder price shown on the site. Default `€12` |

### Selling hosted accounts

The hosted service at expenses.nomadwealth.app runs with `ACCOUNTS=1`. It works like the Macros app:

1. In Stripe, create a product with two **one-time** prices, €19 and €12, and a **Payment Link** for each. On both links, under "After payment", choose "Don't show confirmation page" and redirect to `https://your-domain/app/signup?checkout={CHECKOUT_SESSION_ID}`. On the €12 link, turn on "Limit the number of payments" and set it to 100
2. Set `ACCOUNTS=1`, `SESSION_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_PAYMENT_LINK_URL`, `STRIPE_PAYMENT_LINK_ID`, `STRIPE_FOUNDER_LINK_URL` and `STRIPE_FOUNDER_LINK_ID`, then redeploy
3. A visitor taps **Create account**, pays on Stripe and comes back to the signup screen. The server asks Stripe whether that Checkout session is complete and paid, then lets them choose a password. Each purchase opens one account, and the checkout id is kept on the device until it has, so closing the tab after paying loses nothing

While founder spots are left, the site offers €12 for the first 100 accounts, says €19 applies after that and counts down the spots. Stripe is the judge: the site reads the founder link from Stripe, takes the spots left from its payment limit and its count of payments, and switches to the €19 link as soon as Stripe closes the founder link. When Stripe cannot be reached it counts the purchases made through the founder link in its own database instead. `GET /api/offer` returns the same price and spots as JSON for other sites, such as the NomadWealth page, to show.

4. Refunds. In Stripe, under Developers then Webhooks, add an endpoint at `https://your-domain/api/stripe/webhook` for the `charge.refunded` event and set its signing secret as `STRIPE_WEBHOOK_SECRET`. A full refund then closes the account and deletes its data, as the refund policy promises, and frees nothing on the founder link, since Stripe keeps counting refunded payments. A partial refund leaves the account open. The restricted key needs read access to Checkout sessions and Payment Links
5. Currency and tax. Turn on Adaptive Pricing in Stripe (Settings, Payments) to show each buyer the price in their own currency, then set `CHECKOUT_LOCAL_CURRENCY=1`. Selling to consumers in the European Union and the United Kingdom can mean charging their local value added tax. Stripe Tax can calculate and collect it: register where you need to, set the prices as tax inclusive, then set `PRICES_INCLUDE_TAX=1`. Ask an accountant which registrations apply to you

`npm run purchases` lists the accounts paid at each price, with totals, from the database.

Every row in the database belongs to an account and every query is filtered by it. A personal copy keeps signing in with `APP_PASSWORD` as user 1, and the migration gives everything already in its database to that user, so an upgrade changes nothing for it.


Useful scripts:

| Script | Purpose |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Run migrations, then build for production |
| `npm run db:migrate` | Apply migrations |
| `npm run purchases` | Count paid accounts at the founder and the full price |
| `npm run db:generate` | Create a migration after a schema change |
| `npm run lint` | Check the code with ESLint |
| `npm run typecheck` | Check the types |
| `npm test` | Run the unit tests |

Where to change common things: categories and currencies live in `lib/constants.ts`.

---

<p align="center">
  <img src="public/icon-192.png" alt="Nomad Expenses logo" width="80" height="80">
</p>

<p align="center">
  Part of <a href="https://www.nomadwealth.app">NomadWealth</a>. Built and maintained by <a href="https://www.nomad-developer.co.uk/">Costin Botez</a> at <a href="https://www.nomad-developer.co.uk/">Nomad Developer</a> · <a href="https://www.instagram.com/costinbotez/">@costinbotez</a><br />
  Made for a nine month journey from Chiang Mai to Almaty.
</p>
