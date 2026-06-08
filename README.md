# Restaurant Preorder Telegram Bot

An open-source Telegram bot that helps small restaurants accept customer pre-orders, show available meals, reduce waiting time, and manage order status updates.

The first version is intentionally simple: customers register, browse meals, place pickup orders, and pay at the restaurant. The code is structured so payments, delivery, localization, reporting, and a web dashboard can be added later.

## Problem Solved

Small restaurants often receive orders through phone calls or scattered chat messages. This bot gives customers a guided pre-order flow and gives restaurant staff a Telegram-based admin workflow for meal availability and order status management.

## Features

- Customer registration with Telegram ID, username, full name, phone number, and optional address.
- Customer menu with View Menu, Place Order, My Orders, Contact Restaurant, and Help.
- Admin-only meal management through Telegram IDs configured in `.env`.
- Meals include name, description, price, category, availability, preparation time, and optional Telegram photo file ID.
- Customers can view available meals only.
- Pre-order flow for meal, quantity, pickup time, and optional note.
- Order confirmation with pending status and cash-on-pickup payment.
- Admin order status changes: `PENDING`, `ACCEPTED`, `PREPARING`, `READY`, `COMPLETED`, `CANCELLED`.
- Admin notifications for new orders.
- Customer notifications when order status changes.
- PostgreSQL persistence with Prisma ORM.
- Docker Compose for local PostgreSQL.
- Strict TypeScript, dotenv configuration, validation, logging, and basic error handling.

## Tech Stack

- Node.js 20+
- TypeScript
- Telegraf
- PostgreSQL
- Prisma ORM
- Docker Compose
- dotenv

## Project Structure

```text
src/
  bot/
    index.ts
    commands/
    scenes/
    keyboards/
    middlewares/
  config/
  prisma/
  services/
  utils/
prisma/
  schema.prisma
  seed.ts
docker-compose.yml
.env.example
README.md
LICENSE
```

## Create a Telegram Bot

1. Open Telegram and search for `@BotFather`.
2. Send `/newbot`.
3. Choose a display name and bot username.
4. Copy the bot token.
5. Paste the token into `BOT_TOKEN` in your `.env` file.

## Installation

```bash
npm install
cp .env.example .env
```

Edit `.env` with your bot token, database URL, restaurant details, and admin Telegram IDs.

## Environment Variables

```env
BOT_TOKEN=123456789:replace-with-your-telegram-bot-token
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/restaurant_preorder?schema=public
ADMIN_TELEGRAM_IDS=123456789,987654321
RESTAURANT_NAME=Small Restaurant
RESTAURANT_PHONE=+251900000000
```

To get your Telegram ID, message a bot such as `@userinfobot`, or temporarily log `ctx.from.id` while testing.

## Run the Database

```bash
docker compose up -d
```

## Run Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

Optional seed data:

```bash
npm run db:seed
```

## Start Development Server

```bash
npm run dev
```

For production:

```bash
npm run build
npm start
```

## Customer Commands

- `/start` - Register or open the main menu.
- `/menu` - View available meals.
- `/order` - Place a pre-order.
- `/myorders` - View recent orders.
- `/help` - Show help.

## Admin Setup

Add one or more numeric Telegram IDs to `ADMIN_TELEGRAM_IDS`:

```env
ADMIN_TELEGRAM_IDS=123456789,987654321
```

Only those Telegram accounts can use admin features.

## Admin Commands

- `/admin` - Open admin menu.
- `/orders` - View pending orders.
- `/addmeal` - Add a meal through a guided conversation.
- `/meals` - List meals and enable or disable availability.
- `/editmeal <meal_id> <field> <value>` - Edit a meal field.

Supported edit fields:

- `name`
- `description`
- `price`
- `category`
- `prep`
- `available`

Example:

```text
/editmeal clx123abc price 9.50
/editmeal clx123abc available false
```

## Payment

Payment integration is intentionally not included in the MVP. Orders use cash on pickup or pay at restaurant. The order service stores totals and item price snapshots, making it straightforward to add a payment status or payment provider later.

## Development Notes

- Keep business logic in `src/services`.
- Keep bot conversation routing in `src/bot`.
- Keep environment parsing in `src/config/env.ts`.
- Use Prisma migrations for database changes.
- Avoid storing payment credentials until a payment provider is introduced.

## Contribution Guide

Contributions are welcome.

1. Fork the repository.
2. Create a feature branch.
3. Run linting and TypeScript checks before opening a pull request.
4. Add or update documentation when behavior changes.
5. Keep pull requests focused and easy to review.

Useful commands:

```bash
npm run lint
npm run build
```

## Future Roadmap

- Telegram payment integration
- Delivery option
- Amharic language support
- Web dashboard
- Daily sales report
- Inventory tracking
- Customer loyalty points
- Restaurant analytics

## License

MIT
