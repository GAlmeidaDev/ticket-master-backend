import bcrypt from 'bcryptjs'
import { pool } from './pool.js'

const statements = [
  `CREATE TABLE IF NOT EXISTS events (
    id VARCHAR(64) PRIMARY KEY,
    title TEXT NOT NULL,
    venue TEXT NOT NULL,
    city TEXT NOT NULL,
    event_date DATE NOT NULL,
    genre VARCHAR(32) NOT NULL,
    lowest_price INTEGER NOT NULL CHECK (lowest_price >= 0),
    available_tickets INTEGER NOT NULL CHECK (available_tickets >= 0)
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY,
    event_id VARCHAR(64) NOT NULL REFERENCES events(id),
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    user_email VARCHAR(255) NOT NULL,
    total_price INTEGER NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('reserved', 'confirmed', 'cancelled')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NULL,
    confirmed_at TIMESTAMPTZ NULL,
    card_suffix VARCHAR(4) NULL,
    seat_labels TEXT[] NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS event_seats (
    event_id VARCHAR(64) NOT NULL REFERENCES events(id),
    seat_label VARCHAR(16) NOT NULL,
    PRIMARY KEY (event_id, seat_label)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_user_email ON bookings (lower(user_email))`,
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (lower(email))`,
  `CREATE INDEX IF NOT EXISTS idx_events_fts ON events
   USING GIN (
    to_tsvector(
      'simple',
      coalesce(title, '') || ' ' || coalesce(genre, '') || ' ' || coalesce(city, '') || ' ' || coalesce(venue, '')
    )
   )`,
  `DO $$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'bookings' AND column_name = 'payment_last4'
    ) THEN
      ALTER TABLE bookings RENAME COLUMN payment_last4 TO card_suffix;
    END IF;
  END $$`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS expires_at TIMESTAMPTZ NULL`,
  `ALTER TABLE bookings ADD COLUMN IF NOT EXISTS seat_labels TEXT[] NOT NULL DEFAULT '{}'`,
  `DO $$
  BEGIN
    IF EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conname = 'bookings_status_check'
        AND conrelid = 'bookings'::regclass
    ) THEN
      ALTER TABLE bookings DROP CONSTRAINT bookings_status_check;
    END IF;

    ALTER TABLE bookings
      ADD CONSTRAINT bookings_status_check
      CHECK (status IN ('reserved', 'confirmed', 'cancelled'));
  EXCEPTION
    WHEN duplicate_object THEN
      NULL;
  END $$`,
]

const seedEvents = [
  [
    'evt-1',
    'Rock in Rio Warmup',
    'Arena Sul',
    'Sao Paulo',
    '2026-05-12',
    'Rock',
    120,
    58,
  ],
  [
    'evt-2',
    'Samba de Rua',
    'Praca Central',
    'Rio de Janeiro',
    '2026-05-22',
    'Samba',
    80,
    92,
  ],
  [
    'evt-3',
    'Jazz Nights',
    'Teatro Aurora',
    'Belo Horizonte',
    '2026-06-02',
    'Jazz',
    95,
    44,
  ],
  [
    'evt-4',
    'Eletronica na Praia',
    'Beach Stage',
    'Florianopolis',
    '2026-06-11',
    'Eletronica',
    140,
    29,
  ],
] as const

export async function migrate() {
  for (const sql of statements) {
    await pool.query(sql)
  }

  const count = await pool.query<{ n: string }>(
    'SELECT COUNT(*)::text AS n FROM events',
  )
  if (Number.parseInt(count.rows[0].n, 10) === 0) {
    for (const row of seedEvents) {
      await pool.query(
        `INSERT INTO events (id, title, venue, city, event_date, genre, lowest_price, available_tickets)
         VALUES ($1, $2, $3, $4, $5::date, $6, $7, $8)
         ON CONFLICT (id) DO NOTHING`,
        [...row],
      )
    }
  }

  await seedSeatsIfEmpty()

  await seedUsersIfEmpty()
}

async function seedSeatsIfEmpty() {
  const events = await pool.query<{ id: string }>(`SELECT id FROM events`)
  for (const event of events.rows) {
    const existing = await pool.query<{ n: string }>(
      `SELECT COUNT(*)::text AS n FROM event_seats WHERE event_id = $1`,
      [event.id],
    )
    if (Number.parseInt(existing.rows[0].n, 10) > 0) {
      continue
    }
    await pool.query(
      `INSERT INTO event_seats (event_id, seat_label)
       SELECT $1, 'A' || gs::text
       FROM generate_series(1, 60) gs`,
      [event.id],
    )
  }
}

async function seedUsersIfEmpty() {
  const count = await pool.query<{ n: string }>(
    'SELECT COUNT(*)::text AS n FROM users',
  )
  if (Number.parseInt(count.rows[0].n, 10) > 0) {
    return
  }

  const hash = bcrypt.hashSync('123456', 10)
  await pool.query(
    `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3)`,
    ['admin@ticketmaster.dev', hash, 'Admin User'],
  )
}
