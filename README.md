# Church Bulletin

A multi-church web app for weekly bulletins. Each bulletin is one 8.5×11 sheet, printed landscape on both sides and folded in half. Finished pages are 5.5×8.5 inches.

Sign-in uses Grok Build. Super Admins create churches and invite users. Creators can share templates and bulletins with other members of the same church.

## Local development

```bash
npm install
npm run dev
```

The app uses PGlite when `DATABASE_URL` is unset. Data is stored in `.pglite/`.
