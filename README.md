# ticket-master-backend

API for Ticket Master with **PostgreSQL** persistence.

## Postgres (local)

```bash
cp .env.example .env
docker compose up -d
npm install
npm run dev
```

- Default URL in `.env.example`: `postgresql://ticketmaster:ticketmaster@localhost:5433/ticketmaster` (port **5433** avoids clashing with a local Postgres on 5432)
- On startup the app runs migrations (tables + seed events if the database is empty).

## Run

Requires `DATABASE_URL` (see above).

```bash
npm install
npm run dev
```

## Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me` (Bearer)
- `GET /health` (includes `database: up|down`)
- `GET /search?term=&location=&type=&date=` (date = `YYYY-MM-DD`)
- `GET /events?q=rock`
- `GET /events/:eventId`
- `GET /bookings` (Bearer)
- `POST /bookings/reserve` (Bearer)
- `PUT /bookings/confirm` (Bearer)
- `GET /docs/` — Swagger UI

### Reserve payload

```json
{
  "eventId": "evt-1",
  "quantity": 2
}
```

### Confirm payload (mock — no card data)

```json
{
  "bookingId": "<uuid>"
}
```

With Stripe, the client confirms payment with Stripe.js; your backend only receives a payment intent ID or webhook, not PAN or typed “last 4” from a custom form.
