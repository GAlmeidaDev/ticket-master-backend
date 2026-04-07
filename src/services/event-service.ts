import 'dotenv/config'
import { env } from '../config/env.js'
import { eventRoutes } from '../modules/events/events.routes.js'
import { healthRoutes } from '../modules/health/health.routes.js'
import { buildServiceApp } from './shared.js'

const port = Number.parseInt(process.env.EVENT_SERVICE_PORT ?? '3001', 10)

if (!env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const app = buildServiceApp()
app.use('/health', healthRoutes)
app.use('/events', eventRoutes)

app.listen(Number.isNaN(port) ? 3001 : port, () => {
  console.log(`event-service running on http://localhost:${port}`)
})
