import { randomUUID } from 'node:crypto'
import { pool } from '../../db/pool.js'
import type { Booking } from './bookings.service.types.js'

export type { Booking } from './bookings.service.types.js'

type ReserveInput = {
  eventId: string
  seatLabels: string[]
  userEmail: string
}

function mapBookingRow(row: {
  id: string
  event_id: string
  quantity: number
  user_email: string
  total_price: number
  status: string
  created_at: Date
  confirmed_at: Date | null
  card_suffix: string | null
  expires_at?: Date | null
  seat_labels?: string[] | null
  event_title?: string | null
}): Booking {
  const booking: Booking = {
    id: row.id,
    eventId: row.event_id,
    quantity: row.quantity,
    userEmail: row.user_email,
    totalPrice: row.total_price,
    status: row.status as Booking['status'],
    createdAt: row.created_at.toISOString(),
    expiresAt: row.expires_at?.toISOString() ?? undefined,
    confirmedAt: row.confirmed_at?.toISOString(),
    cardSuffix: row.card_suffix ?? undefined,
    seatLabels: row.seat_labels ?? [],
  }
  if (row.event_title) {
    booking.eventTitle = row.event_title
  }
  return booking
}

export class BookingsService {
  async create(input: ReserveInput) {
    const seatLabels = Array.from(
      new Set(input.seatLabels.map((seat) => seat.trim().toUpperCase())),
    ).filter(Boolean)
    const quantity = seatLabels.length

    if (quantity <= 0 || quantity > 10) {
      return { ok: false as const, reason: 'INVALID_QUANTITY' as const }
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const seatRows = await client.query<{ seat_label: string }>(
        `SELECT seat_label
         FROM event_seats
         WHERE event_id = $1 AND seat_label = ANY($2::text[])
         FOR UPDATE`,
        [input.eventId, seatLabels],
      )
      if (seatRows.rowCount !== quantity) {
        await client.query('ROLLBACK')
        return { ok: false as const, reason: 'SEATS_UNAVAILABLE' as const }
      }

      const occupied = await client.query(
        `SELECT 1
         FROM bookings
         WHERE event_id = $1
           AND status IN ('reserved', 'confirmed')
           AND seat_labels && $2::text[]
         LIMIT 1`,
        [input.eventId, seatLabels],
      )
      if ((occupied.rowCount ?? 0) > 0) {
        await client.query('ROLLBACK')
        return { ok: false as const, reason: 'SEATS_UNAVAILABLE' as const }
      }

      const updated = await client.query<{
        lowest_price: number
        available_tickets: number
      }>(
        `UPDATE events
         SET available_tickets = available_tickets - $1
         WHERE id = $2 AND available_tickets >= $1
         RETURNING lowest_price, available_tickets`,
        [quantity, input.eventId],
      )

      if (updated.rowCount === 0) {
        await client.query('ROLLBACK')
        const exists = await client.query(
          `SELECT 1 FROM events WHERE id = $1`,
          [input.eventId],
        )
        if (exists.rowCount === 0) {
          return { ok: false as const, reason: 'EVENT_NOT_FOUND' as const }
        }
        return { ok: false as const, reason: 'INSUFFICIENT_TICKETS' as const }
      }

      const lowestPrice = updated.rows[0].lowest_price
      const bookingId = randomUUID()
      const email = input.userEmail.toLowerCase()
      const totalPrice = lowestPrice * quantity

      await client.query(
        `INSERT INTO bookings (id, event_id, quantity, user_email, total_price, status, seat_labels, expires_at)
         VALUES ($1, $2, $3, $4, $5, 'reserved', $6::text[], now() + interval '7 minutes')`,
        [bookingId, input.eventId, quantity, email, totalPrice, seatLabels],
      )

      await client.query('COMMIT')

      const booking: Booking = {
        id: bookingId,
        eventId: input.eventId,
        quantity,
        userEmail: email,
        totalPrice,
        status: 'reserved',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 7 * 60 * 1000).toISOString(),
        seatLabels,
      }

      return { ok: true as const, booking }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async listForUser(
    userEmail: string,
    pagination: { limit: number; offset: number },
  ): Promise<{ items: Booking[]; total: number }> {
    await this.expireStaleReservationsForUser(userEmail)

    const countResult = await pool.query<{ c: string }>(
      `SELECT COUNT(*)::text AS c FROM bookings WHERE lower(user_email) = lower($1)`,
      [userEmail],
    )
    const total = Number.parseInt(countResult.rows[0].c, 10)

    const result = await pool.query(
      `SELECT b.id, b.event_id, b.quantity, b.user_email, b.total_price, b.status,
              b.created_at, b.expires_at, b.confirmed_at, b.card_suffix, b.seat_labels,
              e.title AS event_title
       FROM bookings b
       INNER JOIN events e ON e.id = b.event_id
       WHERE lower(b.user_email) = lower($1)
       ORDER BY b.created_at DESC
       LIMIT $2 OFFSET $3`,
      [userEmail, pagination.limit, pagination.offset],
    )

    return {
      total,
      items: result.rows.map(mapBookingRow),
    }
  }

  async confirm(bookingId: string, userEmail: string) {
    const email = userEmail.toLowerCase()

    await this.expireStaleReservationsForUser(email)

    const existing = await pool.query<{
      user_email: string
      status: string
      expires_at: Date | null
    }>(`SELECT user_email, status, expires_at FROM bookings WHERE id = $1`, [bookingId])

    if (existing.rowCount === 0) {
      return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
    }

    if (existing.rows[0].user_email.toLowerCase() !== email) {
      return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
    }

    if (existing.rows[0].status !== 'reserved') {
      return { ok: false as const, reason: 'ALREADY_CONFIRMED' as const }
    }
    if (existing.rows[0].expires_at && existing.rows[0].expires_at <= new Date()) {
      return { ok: false as const, reason: 'EXPIRED' as const }
    }

    const result = await pool.query(
      `UPDATE bookings
       SET status = 'confirmed', confirmed_at = now(), card_suffix = NULL
       WHERE id = $1
         AND lower(user_email) = lower($2)
         AND status = 'reserved'
         AND (expires_at IS NULL OR expires_at > now())
       RETURNING id, event_id, quantity, user_email, total_price, status, created_at, expires_at, confirmed_at, card_suffix, seat_labels`,
      [bookingId, email],
    )

    const row = result.rows[0]
    if (!row) {
      return { ok: false as const, reason: 'ALREADY_CONFIRMED' as const }
    }

    return { ok: true as const, booking: mapBookingRow(row) }
  }

  async cancel(bookingId: string, userEmail: string) {
    const email = userEmail.toLowerCase()
    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const locked = await client.query<{
        status: string
        quantity: number
        event_id: string
        user_email: string
      }>(
        `SELECT status, quantity, event_id, user_email
         FROM bookings WHERE id = $1 FOR UPDATE`,
        [bookingId],
      )

      if (locked.rowCount === 0) {
        await client.query('ROLLBACK')
        return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
      }

      const row = locked.rows[0]
      if (row.user_email.toLowerCase() !== email) {
        await client.query('ROLLBACK')
        return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
      }

      if (row.status !== 'reserved') {
        await client.query('ROLLBACK')
        return { ok: false as const, reason: 'NOT_CANCELLABLE' as const }
      }

      await client.query(
        `UPDATE bookings SET status = 'cancelled' WHERE id = $1`,
        [bookingId],
      )
      await client.query(
        `UPDATE events SET available_tickets = available_tickets + $1 WHERE id = $2`,
        [row.quantity, row.event_id],
      )

      await client.query('COMMIT')

      const refreshed = await pool.query(
        `SELECT b.id, b.event_id, b.quantity, b.user_email, b.total_price, b.status,
                b.created_at, b.expires_at, b.confirmed_at, b.card_suffix, b.seat_labels,
                e.title AS event_title
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.id = $1`,
        [bookingId],
      )
      const out = refreshed.rows[0]
      if (!out) {
        return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
      }

      return { ok: true as const, booking: mapBookingRow(out) }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  private async expireStaleReservationsForUser(userEmail: string) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const expired = await client.query<{
        id: string
        event_id: string
        quantity: number
      }>(
        `SELECT id, event_id, quantity
         FROM bookings
         WHERE lower(user_email) = lower($1)
           AND status = 'reserved'
           AND expires_at IS NOT NULL
           AND expires_at <= now()
         FOR UPDATE`,
        [userEmail],
      )

      for (const row of expired.rows) {
        await client.query(`UPDATE bookings SET status = 'cancelled' WHERE id = $1`, [
          row.id,
        ])
        await client.query(
          `UPDATE events SET available_tickets = available_tickets + $1 WHERE id = $2`,
          [row.quantity, row.event_id],
        )
      }
      await client.query('COMMIT')
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }
}

export const bookingsService = new BookingsService()
