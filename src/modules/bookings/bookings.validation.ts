import { z } from 'zod'
import { paginationSchema } from '../../lib/pagination.schema.js'

export const reserveSchema = z.object({
  eventId: z.string().trim().min(1),
  seatLabels: z.array(z.string().trim().min(1)).min(1).max(10),
})

export const bookingIdSchema = z.object({
  bookingId: z.string().trim().uuid(),
})

export const listBookingsQuerySchema = paginationSchema
