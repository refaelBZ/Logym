# Logym waitlist server

Takes early-access signups from the landing page (logym.fit). The Logym app has its own server in the Logym-App repository; the old web app API that lived here was removed.

## Endpoint

`POST /waitlist` with JSON `{ email, source?, page?, utm? }`. Answers `{ ok: true }` for a new or repeated email, `400` for an invalid one, `429` after 10 requests in 10 minutes from one visitor.

## Environment

- `MONGO_URI`: connection string. Use a database user that can only add to the `waitlist` collection (custom role with `insert`, `createCollection` and `createIndex` on `<db>.waitlist`).
- `CLIENT_ORIGIN` or `CLIENT_ORIGINS` (optional): extra browser origins, comma-separated. logym.fit and www.logym.fit are always allowed.
- `PORT` (optional, default 2500).

## Run

```bash
npm install
npm start
```
