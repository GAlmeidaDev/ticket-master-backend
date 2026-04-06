# ticket-master-backend

Initial backend with in-memory data for Ticket Master.

## Run

```bash
npm install
npm run dev
```

## Endpoints

- `GET /health`
- `GET /events?q=rock`
- `GET /events/:eventId`
- `GET /bookings`
- `POST /bookings/reserve`

### Reserve payload

```json
{
  "eventId": "evt-1",
  "quantity": 2,
  "userEmail": "user@example.com"
}
```
