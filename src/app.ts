import cors from 'cors'
import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { authRoutes } from './modules/auth/auth.routes.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { eventRoutes } from './modules/events/events.routes.js'
import { bookingRoutes } from './modules/bookings/bookings.routes.js'
import { openApiDocument } from './docs/openapi.js'

export function buildApp() {
  const app = express()

  app.use(cors())
  app.use(express.json())
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument))

  app.use('/auth', authRoutes)
  app.use('/health', healthRoutes)
  app.use('/events', eventRoutes)
  app.use('/bookings', bookingRoutes)

  return app
}
