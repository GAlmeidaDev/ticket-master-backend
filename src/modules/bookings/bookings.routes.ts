import { Router } from 'express'
import {
  cancelBooking,
  confirmBooking,
  createBooking,
  listBookings,
} from './bookings.controller.js'
import { requireAuth } from '../auth/auth.middleware.js'
import { validate } from '../../lib/validation.js'
import {
  bookingIdSchema,
  listBookingsQuerySchema,
  reserveSchema,
} from './bookings.validation.js'

export const bookingRoutes = Router()

bookingRoutes.get(
  '/',
  requireAuth,
  validate({ query: listBookingsQuerySchema }),
  listBookings,
)
bookingRoutes.post(
  '/reserve',
  requireAuth,
  validate({ body: reserveSchema }),
  createBooking,
)
bookingRoutes.put(
  '/confirm',
  requireAuth,
  validate({ body: bookingIdSchema }),
  confirmBooking,
)
bookingRoutes.post(
  '/cancel',
  requireAuth,
  validate({ body: bookingIdSchema }),
  cancelBooking,
)
