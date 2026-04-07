import type { Request, Response } from 'express'
import { env } from '../../config/env.js'
import { parsePagination } from '../../lib/pagination.js'
import { eventsService } from '../events/events.service.js'
import {
  isElasticReachable,
  searchEventsFromElastic,
} from './search.elastic.service.js'

export async function searchEvents(req: Request, res: Response) {
  const term = typeof req.query.term === 'string' ? req.query.term : undefined
  const location =
    typeof req.query.location === 'string' ? req.query.location : undefined
  const type = typeof req.query.type === 'string' ? req.query.type : undefined
  const date = typeof req.query.date === 'string' ? req.query.date : undefined

  const { limit, offset } = parsePagination(req.query)
  const filters = { term, location, type, date }
  const requestTag = `[search][${new Date().toISOString()}]`
  let items: Awaited<ReturnType<typeof eventsService.search>>['items']
  let total = 0

  const elasticEnabled = env.USE_ELASTICSEARCH
  const elasticReachable = elasticEnabled ? await isElasticReachable() : false

  console.info(
    `${requestTag} incoming`,
    JSON.stringify({
      source: elasticEnabled && elasticReachable ? 'elasticsearch' : 'postgres',
      elasticEnabled,
      elasticReachable,
      filters,
      limit,
      offset,
    }),
  )

  if (elasticEnabled && elasticReachable) {
    const result = await searchEventsFromElastic(
      filters,
      { limit, offset },
    )
    items = result.items
    total = result.total
  } else {
    const result = await eventsService.search(
      filters,
      { limit, offset },
    )
    items = result.items
    total = result.total
  }

  console.info(
    `${requestTag} result`,
    JSON.stringify({
      source: elasticEnabled && elasticReachable ? 'elasticsearch' : 'postgres',
      total,
      returnedItems: items.length,
      firstIds: items.slice(0, 5).map((item) => item.id),
    }),
  )

  return res.json({
    total,
    limit,
    offset,
    items,
  })
}
