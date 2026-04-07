import { Client } from '@elastic/elasticsearch'
import { env } from '../../config/env.js'
import type { EventItem } from '../events/events.types.js'

type SearchFilters = {
  term?: string
  location?: string
  type?: string
  date?: string
}

const esClient = new Client({
  node: env.ELASTICSEARCH_URL,
  headers: {
    accept: 'application/vnd.elasticsearch+json; compatible-with=8',
    'content-type': 'application/vnd.elasticsearch+json; compatible-with=8',
  },
})

type ElasticDoc = {
  id: string
  title: string
  venue: string
  city: string
  genre: string
  event_date: string
  lowest_price: number
  available_tickets: number
}

function toEventItem(doc: ElasticDoc): EventItem {
  return {
    id: doc.id,
    title: doc.title,
    venue: doc.venue,
    city: doc.city,
    date: doc.event_date,
    genre: doc.genre as EventItem['genre'],
    lowestPrice: doc.lowest_price,
    availableTickets: doc.available_tickets,
  }
}

export async function searchEventsFromElastic(
  filters: SearchFilters,
  pagination: { limit: number; offset: number },
): Promise<{ total: number; items: EventItem[] }> {
  const must: Array<Record<string, unknown>> = []
  const filter: Array<Record<string, unknown>> = []

  if (filters.term?.trim()) {
    must.push({
      multi_match: {
        query: filters.term.trim(),
        fields: ['title^3', 'genre^2', 'city', 'venue'],
        fuzziness: 'AUTO',
      },
    })
  }

  if (filters.location?.trim()) {
    must.push({
      multi_match: {
        query: filters.location.trim(),
        fields: ['city^2', 'venue'],
        fuzziness: 'AUTO',
      },
    })
  }

  if (filters.type?.trim()) {
    must.push({
      match: {
        genre: {
          query: filters.type.trim(),
          fuzziness: 'AUTO',
        },
      },
    })
  }

  if (filters.date?.trim()) {
    filter.push({
      term: { event_date: filters.date.trim() },
    })
  }

  const query =
    must.length > 0 || filter.length > 0
      ? { bool: { must, filter } }
      : { match_all: {} }

  console.info(
    '[search][elastic] query',
    JSON.stringify({
      index: env.ELASTICSEARCH_INDEX_EVENTS,
      filters,
      pagination,
      mustCount: must.length,
      filterCount: filter.length,
    }),
  )

  const response = await esClient.search<ElasticDoc>({
    index: env.ELASTICSEARCH_INDEX_EVENTS,
    from: pagination.offset,
    size: pagination.limit,
    query,
    sort: must.length > 0 ? ['_score', { event_date: 'asc' }] : [{ event_date: 'asc' }],
  })

  const totalRaw = response.hits.total
  const total =
    typeof totalRaw === 'number'
      ? totalRaw
      : (totalRaw?.value ?? 0)

  const items = response.hits.hits
    .map((hit) => hit._source)
    .filter((doc): doc is ElasticDoc => Boolean(doc))
    .map(toEventItem)

  console.info(
    '[search][elastic] response',
    JSON.stringify({
      total,
      returnedItems: items.length,
      firstIds: items.slice(0, 5).map((item) => item.id),
    }),
  )

  return { total, items }
}

export async function isElasticReachable() {
  try {
    await esClient.ping()
    return true
  } catch {
    return false
  }
}
