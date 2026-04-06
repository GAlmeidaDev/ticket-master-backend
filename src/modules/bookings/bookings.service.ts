import { randomUUID } from 'node:crypto'
import { pool } from '../../db/pool.js'
import type { Booking } from './bookings.service.types.js'

export type { Booking } from './bookings.service.types.js'

type ReserveInput = {
  eventId: string
  quantity: number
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
  payment_last4: string | null
}): Booking {
  return {
    id: row.id,
    eventId: row.event_id,
    quantity: row.quantity,
    userEmail: row.user_email,
    totalPrice: row.total_price,
    status: row.status as Booking['status'],
    createdAt: row.created_at.toISOString(),
    confirmedAt: row.confirmed_at?.toISOString(),
    paymentLast4: row.payment_last4 ?? undefined,
  }
}

export class BookingsService {
  async create(input: ReserveInput) {
    if (input.quantity <= 0 || !Number.isInteger(input.quantity)) {
      return { ok: false as const, reason: 'INVALID_QUANTITY' as const }
    }

    const client = await pool.connect()
    try {
      await client.query('BEGIN')

      const updated = await client.query<{
        lowest_price: number
        available_tickets: number
      }>(
        `UPDATE events
         SET available_tickets = available_tickets - $1
         WHERE id = $2 AND available_tickets >= $1
         RETURNING lowest_price, available_tickets`,
        [input.quantity, input.eventId],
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
      const totalPrice = lowestPrice * input.quantity

      await client.query(
        `INSERT INTO bookings (id, event_id, quantity, user_email, total_price, status)
         VALUES ($1, $2, $3, $4, $5, 'reserved')`,
        [bookingId, input.eventId, input.quantity, email, totalPrice],
      )

      await client.query('COMMIT')

      const booking: Booking = {
        id: bookingId,
        eventId: input.eventId,
        quantity: input.quantity,
        userEmail: email,
        totalPrice,
        status: 'reserved',
        createdAt: new Date().toISOString(),
      }

      return { ok: true as const, booking }
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  }

  async listForUser(userEmail: string): Promise<Booking[]> {
    const result = await pool.query(
      `SELECT id, event_id, quantity, user_email, total_price, status, created_at, confirmed_at, payment_last4
       FROM bookings
       WHERE lower(user_email) = lower($1)
       ORDER BY created_at DESC`,
      [userEmail],
    )
    return result.rows.map(mapBookingRow)
  }

  async confirm(
    bookingId: string,
    userEmail: string,
    paymentDetails?: { cardLast4?: string },
  ) {
    const email = userEmail.toLowerCase()
    const last4Raw = paymentDetails?.cardLast4?.replace(/\D/g, '').slice(-4)
    const paymentLast4 =
      last4Raw && last4Raw.length === 4 ? last4Raw : null

    const existing = await pool.query<{
      user_email: string
      status: string
    }>(`SELECT user_email, status FROM bookings WHERE id = $1`, [bookingId])

    if (existing.rowCount === 0) {
      return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
    }

    if (existing.rows[0].user_email.toLowerCase() !== email) {
      return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
    }

    if (existing.rows[0].status !== 'reserved') {
      return { ok: false as const, reason: 'ALREADY_CONFIRMED' as const }
    }

    const result = await pool.query(
      `UPDATE bookings
       SET status = 'confirmed', confirmed_at = now(), payment_last4 = COALESCE($3, payment_last4)
       WHERE id = $1 AND lower(user_email) = lower($2) AND status = 'reserved'
       RETURNING id, event_id, quantity, user_email, total_price, status, created_at, confirmed_at, payment_last4`,
      [bookingId, email, paymentLast4],
    )

    const row = result.rows[0]
    if (!row) {
      return { ok: false as const, reason: 'ALREADY_CONFIRMED' as const }
    }

    return { ok: true as const, booking: mapBookingRow(row) }
  }
}

export const bookingsService = new BookingsService()
