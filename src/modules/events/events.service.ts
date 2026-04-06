import { pool } from '../../db/pool.js'
import type { EventGenre, EventItem } from './events.types.js'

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

export class EventsService {
  async list(search?: string): Promise<EventItem[]> {
    if (!search?.trim()) {
      const result = await pool.query(
        `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets
         FROM events
         ORDER BY event_date`,
      )
      return result.rows.map(mapEventRow)
    }

    const safe = search.trim().replace(/[%_\\]/g, '')
    const pattern = `%${safe}%`
    const result = await pool.query(
      `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets
       FROM events
       WHERE title ILIKE $1 OR city ILIKE $1 OR venue ILIKE $1 OR genre ILIKE $1
       ORDER BY event_date`,
      [pattern],
    )
    return result.rows.map(mapEventRow)
  }

  async search(filters: {
    term?: string
    location?: string
    type?: string
    date?: string
  }): Promise<EventItem[]> {
    const parts: string[] = []
    const params: string[] = []
    let n = 1

    if (filters.term?.trim()) {
      const safe = filters.term.trim().replace(/[%_\\]/g, '')
      params.push(`%${safe}%`)
      parts.push(`(title ILIKE $${n} OR genre ILIKE $${n})`)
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
    const result = await pool.query(
      `SELECT id, title, venue, city, event_date, genre, lowest_price, available_tickets
       FROM events
       ${where}
       ORDER BY event_date`,
      params,
    )
    return result.rows.map(mapEventRow)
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
}

export const eventsService = new EventsService()
