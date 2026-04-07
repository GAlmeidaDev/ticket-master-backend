import 'dotenv/config'
import { env } from '../config/env.js'
import { healthRoutes } from '../modules/health/health.routes.js'
import { bookingRoutes } from '../modules/bookings/bookings.routes.js'
import { authRoutes } from '../modules/auth/auth.routes.js'
import { buildServiceApp } from './shared.js'

const port = Number.parseInt(process.env.BOOKING_SERVICE_PORT ?? '3002', 10)

if (!env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const app = buildServiceApp()
app.use('/health', healthRoutes)
app.use('/auth', authRoutes)
app.use('/bookings', bookingRoutes)

app.listen(Number.isNaN(port) ? 3002 : port, () => {
  console.log(`booking-service running on http://localhost:${port}`)
})
