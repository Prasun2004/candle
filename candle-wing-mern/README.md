# Candle Wing — MERN (local)

Two sites from the original Candle Wing shop, rewritten so you can edit them in React, Express, and MongoDB.

| App | URL | Folder |
| --- | --- | --- |
| Customer storefront | http://localhost:5173 | `frontend` |
| Owner studio (admin) | http://localhost:5173/admin | `frontend` (route `/admin`) |
| API | http://localhost:8000 | `backend` |

The storefront and the admin studio are one React app with two routes. The API is Express + MongoDB.

## What you need installed

- Node.js 18 or newer
- MongoDB running on port 27017

Docker option for MongoDB:

```bash
docker run -d --name candle-mongo -p 27017:27017 mongo:7
```

## Environment files

Already filled for local use. Copies with comments:

- [backend/.env](backend/.env) and [backend/.env.example](backend/.env.example)
- [frontend/.env](frontend/.env) and [frontend/.env.example](frontend/.env.example)

| Variable | Where | Meaning |
| --- | --- | --- |
| `PORT` | backend | API port. Default `8000`. |
| `MONGO_URI` | backend | Mongo connection. Default `mongodb://127.0.0.1:27017/candlewing`. |
| `FRONTEND_ORIGIN` | backend | CORS origin. Must be `http://localhost:5173`. |
| `JWT_SECRET` | backend | Signs the admin login token. Change this. |
| `ADMIN_USERNAME` | backend | Owner studio login id. Default `candlewing`. |
| `ADMIN_PASSWORD` | backend | Owner studio password. Default `candlewing`. |
| `VITE_API_URL` | frontend | API base URL. Default `http://localhost:8000`. |

Restart the API after you change `backend/.env`. Restart Vite after you change `frontend/.env`.

## Run locally

Terminal 1 — API:

```bash
cd backend
npm install
npm run dev
```

Terminal 2 — React:

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173 for the shop. Open http://localhost:5173/admin and sign in with `candlewing` / `candlewing` (unless you changed `.env`).

The first API start seeds three published candles (Peony, Amber Hour, Bloom Box) and default contact links.

## What was kept from the original

- Storefront: collection filters, product detail, search, WhatsApp enquire, social links, reviews
- Admin: product catalog (add, edit, delete, photo, draft/published, stock), contact links, reviews
- Prices in rupees. Photos up to 5 MB (JPEG, PNG, WebP) saved in `backend/uploads`

Orders were not in the original shop (that API returned “enquire on WhatsApp”), so they are not here either.
