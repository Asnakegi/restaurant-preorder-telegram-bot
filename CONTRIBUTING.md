# Contributing

Thanks for helping improve Restaurant Preorder Telegram Bot.

## Local Development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Start PostgreSQL with `docker compose up -d`.
4. Run Prisma migrations with `npm run prisma:migrate`.
5. Start the bot with `npm run dev`.

## Pull Requests

- Keep changes focused.
- Use clear commit messages.
- Include screenshots or chat transcripts for bot flow changes when useful.
- Update `README.md` when setup or behavior changes.
- Run `npm run lint` and `npm run build` before submitting.

## Code Style

- TypeScript strict mode is enabled.
- Prefer services for database-backed business logic.
- Keep Telegram handlers small and readable.
- Validate user input before writing to the database.
