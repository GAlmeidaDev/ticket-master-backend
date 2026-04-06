import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import swaggerUi from 'swagger-ui-express'
import { env } from './config/env.js'
import { errorHandler } from './middleware/errorHandler.js'
import { authRoutes } from './modules/auth/auth.routes.js'
import { healthRoutes } from './modules/health/health.routes.js'
import { eventRoutes } from './modules/events/events.routes.js'
import { bookingRoutes } from './modules/bookings/bookings.routes.js'
import { searchRoutes } from './modules/search/search.routes.js'
import { openApiDocument } from './docs/openapi.js'

function corsOrigin(): true | string[] {
  const raw = env.ALLOWED_ORIGINS.trim()
  if (!raw) {
    return true
  }
  return raw.split(',').map((s) => s.trim()).filter(Boolean)
}

export function buildApp() {
  const app = express()

  app.set('trust proxy', 1)

  app.use(
    cors({
      origin: corsOrigin(),
    }),
  )
  app.use(express.json())

  const globalLimiter = rateLimit({
    windowMs: 60_000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
  })
  const authLimiter = rateLimit({
    windowMs: 60_000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
  })
  const bookingLimiter = rateLimit({
    windowMs: 60_000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  })

  app.use(globalLimiter)
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument))

  app.use('/auth', authLimiter, authRoutes)
  app.use('/health', healthRoutes)
  app.use('/search', searchRoutes)
  app.use('/events', eventRoutes)
  app.use('/bookings', bookingLimiter, bookingRoutes)

  app.use(errorHandler)

  return app
}
