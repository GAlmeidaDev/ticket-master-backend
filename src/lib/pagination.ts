import type { Request } from 'express'

const DEFAULT_LIMIT = 50
const MAX_LIMIT = 100

export function parsePagination(
  query: Request['query'],
): { limit: number; offset: number } {
  let limit = DEFAULT_LIMIT
  let offset = 0

  const limitRaw = query.limit
  if (typeof limitRaw === 'string') {
    const n = Number.parseInt(limitRaw, 10)
    if (Number.isFinite(n)) {
      limit = Math.min(Math.max(1, n), MAX_LIMIT)
    }
  }

  const offsetRaw = query.offset
  if (typeof offsetRaw === 'string') {
    const n = Number.parseInt(offsetRaw, 10)
    if (Number.isFinite(n) && n >= 0) {
      offset = n
    }
  }

  return { limit, offset }
}
