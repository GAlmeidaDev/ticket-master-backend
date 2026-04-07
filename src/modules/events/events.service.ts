import { pool } from '../../db/pool.js'
import type { EventGenre, EventItem, EventSeat } from './events.types.js'

function mapEventRow(row: {
  id: string
  title: string
  venue: string
  city: string
  event_date: Date | string
  genre: string
  lowest_price: number
  available_tickets: number
}): EventItem {
  const d = row.event_date
  const dateStr =
    typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10)
  return {
    id: row.id,
    title: row.title,
    venue: row.venue,
    city: row.city,
    date: dateStr,
    genre: row.genre as EventGenre,
    lowestPrice: row.lowest_price,
    availableTickets: row.available_tickets,
  }
}

type Page = { limit: number; offset: number }
const FTS_VECTOR =
  "to_tsvector('simple', coalesce(title, '') || ' ' || coalesce(genre, '') || ' ' || coalesce(city, '') || ' ' || coalesce(venue, ''))"

function mapRowsWithTotal(
  rows: Array<
    Record<string, unknown> & { __total?: string | number | bigint }
  >,
): { items: EventItem[]; total: number } {
  if (rows.length === 0) {
    return { items: [], total: 0 }
  }
  const rawTotal = rows[0].__total
  const total =
    typeof rawTotal === 'bigint'
      ? Number(rawTotal)
      : typeof rawTotal === 'string'
        ? Number.parseInt(rawTotal, 10)
        : Number(rawTotal)
  const items = rows.map((row) => {
    const { __total: _t, ...rest } = row
    return mapEventRow(
      rest as Parameters<typeof mapEventRow>[0],
    )
  })
  return { items, total }
}

export class EventsService {
  async list(
    search: string | undefined,
    pagination: Page,
  ): Promise<{ items: EventItem[]; total: number }> {
    if (!search?.trim()) {
      const result = await pool.query(
        `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets,
                COUNT(*) OVER() AS __total
         FROM events
         ORDER BY event_date
         LIMIT $1 OFFSET $2`,
        [pagination.limit, pagination.offset],
      )
      return mapRowsWithTotal(result.rows)
    }

    const term = search.trim()
    const result = await pool.query(
      `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets,
              COUNT(*) OVER() AS __total
       FROM events
       WHERE ${FTS_VECTOR} @@ plainto_tsquery('simple', $1)
       ORDER BY ts_rank(${FTS_VECTOR}, plainto_tsquery('simple', $1)) DESC, event_date
       LIMIT $2 OFFSET $3`,
      [term, pagination.limit, pagination.offset],
    )
    return mapRowsWithTotal(result.rows)
  }

  async search(
    filters: {
      term?: string
      location?: string
      type?: string
      date?: string
    },
    pagination: Page,
  ): Promise<{ items: EventItem[]; total: number }> {
    const parts: string[] = []
    const params: string[] = []
    let n = 1

    if (filters.term?.trim()) {
      params.push(filters.term.trim())
      parts.push(`${FTS_VECTOR} @@ plainto_tsquery('simple', $${n})`)
      n += 1
    }

    if (filters.location?.trim()) {
      const safe = filters.location.trim().replace(/[%_\\]/g, '')
      params.push(`%${safe}%`)
      parts.push(`(city ILIKE $${n} OR venue ILIKE $${n})`)
      n += 1
    }

    if (filters.type?.trim()) {
      const safe = filters.type.trim().replace(/[%_\\]/g, '')
      params.push(`%${safe}%`)
      parts.push(`genre ILIKE $${n}`)
      n += 1
    }

    if (filters.date?.trim()) {
      const d = filters.date.trim()
      if (/^\d{4}-\d{2}-\d{2}$/.test(d)) {
        params.push(d)
        parts.push(`event_date = $${n}::date`)
        n += 1
      }
    }

    const where = parts.length > 0 ? `WHERE ${parts.join(' AND ')}` : ''
    const limitParam = n
    const offsetParam = n + 1
    const orderBy = filters.term?.trim()
      ? `ORDER BY ts_rank(${FTS_VECTOR}, plainto_tsquery('simple', $1)) DESC, event_date`
      : 'ORDER BY event_date'
    const result = await pool.query(
      `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets,
              COUNT(*) OVER() AS __total
       FROM events
       ${where}
       ${orderBy}
       LIMIT $${limitParam} OFFSET $${offsetParam}`,
      [...params, pagination.limit, pagination.offset],
    )
    return mapRowsWithTotal(result.rows)
  }

  async findById(eventId: string): Promise<EventItem | undefined> {
    const result = await pool.query(
      `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets
       FROM events
       WHERE id = $1`,
      [eventId],
    )
    const row = result.rows[0]
    return row ? mapEventRow(row) : undefined
  }

  async listSeats(eventId: string): Promise<EventSeat[] | undefined> {
    const exists = await pool.query(`SELECT 1 FROM events WHERE id = $1`, [eventId])
    if (exists.rowCount === 0) {
      return undefined
    }

    const result = await pool.query<{
      seat_label: string
      seat_status: 'available' | 'reserved' | 'confirmed'
    }>(
      `SELECT es.seat_label,
              COALESCE(
                MAX(
                  CASE
                    WHEN b.status = 'confirmed' THEN 'confirmed'
                    WHEN b.status = 'reserved' THEN 'reserved'
                    ELSE NULL
                  END
                ),
                'available'
              )::text AS seat_status
       FROM event_seats es
       LEFT JOIN bookings b
         ON b.event_id = es.event_id
        AND b.status IN ('reserved', 'confirmed')
        AND es.seat_label = ANY(b.seat_labels)
       WHERE es.event_id = $1
       GROUP BY es.seat_label
       ORDER BY es.seat_label`,
      [eventId],
    )

    return result.rows.map((row) => ({
      label: row.seat_label,
      status: row.seat_status,
    }))
  }
}

export const eventsService = new EventsService()
