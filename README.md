# OptionLens API

NestJS REST API for OptionLens. See the [root README](../README.md) for the full architecture and Docker Compose setup.

The API uses Prisma/PostgreSQL for users and saved strategies, Mongoose/MongoDB for uploaded chain and analysis snapshots, and the pure TypeScript module under src/engine for option calculations.

Run npm ci, npx prisma generate, npx prisma migrate deploy, then npm run start:dev. Use npm test, npm run build and npm run lint for checks.

