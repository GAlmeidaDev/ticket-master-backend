import type { Request, Response } from 'express'
import { eventsService } from './events.service.js'

export function listEvents(req: Request, res: Response) {
  const qParam = req.query.q
  const q = typeof qParam === 'string' ? qParam : undefined
  const events = eventsService.list(q)

  return res.json({
    total: events.length,
    items: events,
  })
}

export function getEventById(req: Request, res: Response) {
  const eventIdParam = req.params.eventId
  const eventId = Array.isArray(eventIdParam) ? eventIdParam[0] : eventIdParam
  const event = eventId ? eventsService.findById(eventId) : undefined

  if (!event) {
    return res.status(404).json({
      message: 'Event not found',
    })
  }

  return res.json(event)
}
