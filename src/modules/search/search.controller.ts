import type { Request, Response } from 'express'
import { eventsService } from '../events/events.service.js'

export async function searchEvents(req: Request, res: Response) {
  const term = typeof req.query.term === 'string' ? req.query.term : undefined
  const location =
    typeof req.query.location === 'string' ? req.query.location : undefined
  const type = typeof req.query.type === 'string' ? req.query.type : undefined
  const date = typeof req.query.date === 'string' ? req.query.date : undefined

  const items = await eventsService.search({ term, location, type, date })

  return res.json({
    total: items.length,
    items,
  })
}
