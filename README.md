# ticket-master-backend

API for Ticket Master with **PostgreSQL** persistence.

## Elasticsearch + Debezium CDC

To sync `events` from Postgres to Elasticsearch using CDC:

```bash
cp .env.example .env
docker compose --profile cdc up -d --build
```

This starts:
- Postgres (with logical replication enabled)
- Kafka + Zookeeper
- Kafka Connect (Debezium Postgres source + Elasticsearch sink plugins)
- Elasticsearch + Kibana
- connector bootstrap job (`connect-init`)

Connector files are in `infrastructure/cdc/debezium/`.

Enable Elasticsearch reads in API:

```env
USE_ELASTICSEARCH=true
ELASTICSEARCH_URL=http://localhost:9200
ELASTICSEARCH_INDEX_EVENTS=ticketmaster.public.events
```

The `/search` endpoint uses Elasticsearch when enabled/reachable, with fallback to Postgres.

## How search works

Request flow:

1. Frontend calls `GET /search` on the API Gateway (`:3000`).
2. Gateway forwards to `search-service` (`:3003`).
3. `search-service` checks:
   - `USE_ELASTICSEARCH=true`
   - Elasticsearch reachable (`ping`)
4. If both are true, it runs a query on `ELASTICSEARCH_INDEX_EVENTS`.
5. If not, it falls back to PostgreSQL search (`eventsService.search`).

The index is fed by CDC:

- Postgres `events` table
- Debezium source connector -> Kafka topic `ticketmaster.public.events`
- Elasticsearch sink connector -> index `ticketmaster.public.events`

### Search logs (source + query + result)

When search requests run, `search-service` logs:

- incoming request filters and pagination
- selected source (`elasticsearch` or `postgres`)
- Elasticsearch index/query metadata
- total and first returned IDs

See logs:

```bash
docker logs -f ticket-master-search-service
```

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

## Microservices (incremental split)

This repo now includes service entrypoints:

- `npm run dev:event` -> `event-service` (`/events`, `/health`) on `3001`
- `npm run dev:booking` -> `booking-service` (`/auth`, `/bookings`, `/health`) on `3002`
- `npm run dev:search` -> `search-service` (`/search`, `/health`) on `3003`
- `npm run dev:gateway` -> `api-gateway` on `3000` (proxies to the services above)

Default internal URLs used by gateway:

- `EVENT_SERVICE_URL=http://localhost:3001`
- `BOOKING_SERVICE_URL=http://localhost:3002`
- `SEARCH_SERVICE_URL=http://localhost:3003`

### Run with Docker Compose (microservices)

```bash
docker compose -f docker-compose.microservices.yml up -d --build
```

Services:
- API Gateway: `http://localhost:3000`
- Event Service: `http://localhost:3001`
- Booking Service: `http://localhost:3002`
- Search Service: `http://localhost:3003`

### Observability (Prometheus + Grafana)

Start observability stack together with microservices:

```bash
docker compose \
  -f docker-compose.microservices.yml \
  -f docker-compose.microservices.observability.yml \
  up -d --build
```

Endpoints:
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3004` (admin/admin)
- Blackbox Exporter: `http://localhost:9115`

Prometheus probes health endpoints of gateway/services via blackbox.

## Endpoints

- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/logout` (Bearer — invalidates token in memory)
- `GET /auth/me` (Bearer)
- `GET /health` (includes `database: up|down`)
- `GET /search?term=&location=&type=&date=&limit=&offset=` (date = `YYYY-MM-DD`; pagination optional, default `limit=50`, max `100`)
- `GET /events?q=rock&limit=&offset=`
- `GET /events/:eventId`
- `GET /bookings?limit=&offset=` (Bearer; list includes `eventTitle` per row)
- `POST /bookings/reserve` (Bearer)
- `PUT /bookings/confirm` (Bearer)
- `POST /bookings/cancel` (Bearer) — cancels **reserved** only; tickets return to stock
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

### Cancel payload (releases hold)

```json
{
  "bookingId": "<uuid>"
}
```

With Stripe, the client confirms payment with Stripe.js; your backend only receives a payment intent ID or webhook, not PAN or typed “last 4” from a custom form.
