import { z } from 'zod'
import { paginationSchema } from '../../lib/pagination.schema.js'

export const listEventsQuerySchema = paginationSchema.extend({
  q: z.string().trim().optional(),
})

export const eventParamsSchema = z.object({
  eventId: z.string().trim().min(1),
})
