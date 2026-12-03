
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

## Documentation

The `../docs/` folder currently contains the following documents:

- `M04-CATALOGUE-API-CONTRACT.md`
- `M04-README.md`
- `bundle-builder-spec.md`
- `frontend-pages-spec.md`
- `rental-module-spec.md`

The ER diagram, database requirements, and step-by-step database documentation are not yet available in this folder. These documents are maintained by the M11 team.

## Seed Logins

Password for all sample accounts: `Password@123`

- Admin: `admin@eventloop.lk`
- Customer: `nimali@example.com`
- Supplier: `apex@example.com`
