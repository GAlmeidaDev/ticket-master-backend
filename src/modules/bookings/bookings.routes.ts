import { Router } from 'express'
import {
  confirmBooking,
  createBooking,
  listBookings,
} from './bookings.controller.js'
import { requireAuth } from '../auth/auth.middleware.js'

export const bookingRoutes = Router()

bookingRoutes.get('/', requireAuth, listBookings)
bookingRoutes.post('/reserve', requireAuth, createBooking)
bookingRoutes.put('/confirm', requireAuth, confirmBooking)
