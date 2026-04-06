import { createBooking } from './bookings.controller.js'

export const bookingRoutes = {
  basePath: '/bookings',
  handlers: {
    createBooking,
  },
}
