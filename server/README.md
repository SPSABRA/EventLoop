# EventLoop - Database layer (M08)

MongoDB + Mongoose models, validation and seed data.

```bash
npm install
cp .env.example .env      # then edit MONGODB_URI
npm run seed:reset        # wipe + fill sample data
npm run db:check          # counts + sample queries + rental availability demo
npm test                  # unit tests (add MONGODB_URI_TEST for the real-DB tests)
```

Folders: `src/config` (connectDB) · `src/models` (9 models) · `src/utils` (enums, rental overlap logic) · `src/seed` (data + seed + check) · `tests`.
Full docs: `../docs/` (ER diagram, data requirements, step-by-step).
Seed logins (password `Password@123`): `admin@eventloop.lk`, `nimali@example.com` (customer), `apex@example.com` (supplier).
