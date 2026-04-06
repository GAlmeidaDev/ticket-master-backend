import cors from 'cors'
import express from 'express'
import { healthRoutes } from './modules/health/health.routes.js'
import { eventRoutes } from './modules/events/events.routes.js'
import { bookingRoutes } from './modules/bookings/bookings.routes.js'

export function buildApp() {
  const app = express()

  app.use(cors())
  app.use(express.json())

  app.use('/health', healthRoutes)
  app.use('/events', eventRoutes)
  app.use('/bookings', bookingRoutes)

  return app
}
