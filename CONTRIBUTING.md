# Contributing to OrbitClass

We welcome bug reports, accessibility improvements, and clean pull requests!

## Local Development

```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

## Guidelines

1. Keep the repository **English-only** in UI strings, docs, seed data, and code comments.
2. Never commit real student data, `.db` files, `.env` files, or secrets.
3. Run `npm run typecheck`, `npm run lint`, and `npm test` before opening a PR.
4. Review `CLA.md` before submitting your first external pull request.
