import { z } from 'zod'
import { paginationSchema } from '../../lib/pagination.schema.js'

export const searchQuerySchema = paginationSchema.extend({
  term: z.string().trim().optional(),
  location: z.string().trim().optional(),
  type: z.string().trim().optional(),
  date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})
