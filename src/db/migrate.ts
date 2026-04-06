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
    status VARCHAR(16) NOT NULL CHECK (status IN ('reserved', 'confirmed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    confirmed_at TIMESTAMPTZ NULL,
    card_suffix VARCHAR(4) NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_bookings_user_email ON bookings (lower(user_email))`,
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,
    name TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (lower(email))`,
  `DO $$
  BEGIN
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'bookings' AND column_name = 'payment_last4'
    ) THEN
      ALTER TABLE bookings RENAME COLUMN payment_last4 TO card_suffix;
    END IF;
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

  await seedUsersIfEmpty()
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
