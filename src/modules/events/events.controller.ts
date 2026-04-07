import type { Request, Response } from 'express'
import { parsePagination } from '../../lib/pagination.js'
import { eventsService } from './events.service.js'

export async function listEvents(req: Request, res: Response) {
  const qParam = req.query.q
  const q = typeof qParam === 'string' ? qParam : undefined
  const { limit, offset } = parsePagination(req.query)
  const { items, total } = await eventsService.list(q, { limit, offset })

  return res.json({
    total,
    limit,
    offset,
    items,
  })
}

export async function getEventById(req: Request, res: Response) {
  const eventIdParam = req.params.eventId
  const eventId = Array.isArray(eventIdParam) ? eventIdParam[0] : eventIdParam
  const event = eventId ? await eventsService.findById(eventId) : undefined

  if (!event) {
    return res.status(404).json({
      message: 'Event not found',
    })
  }

  return res.json(event)
}

export async function getEventSeats(req: Request, res: Response) {
  const eventIdParam = req.params.eventId
  const eventId = Array.isArray(eventIdParam) ? eventIdParam[0] : eventIdParam
  const seats = eventId ? await eventsService.listSeats(eventId) : undefined

  if (!seats) {
    return res.status(404).json({ message: 'Event not found' })
  }

  return res.json({ total: seats.length, items: seats })
}
