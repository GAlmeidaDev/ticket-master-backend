import { Router } from 'express'
import { createBooking, listBookings } from './bookings.controller.js'

export const bookingRoutes = Router()

bookingRoutes.get('/', listBookings)
bookingRoutes.post('/reserve', createBooking)
