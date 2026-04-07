import 'dotenv/config'
import { env } from '../config/env.js'
import { healthRoutes } from '../modules/health/health.routes.js'
import { searchRoutes } from '../modules/search/search.routes.js'
import { buildServiceApp } from './shared.js'

const port = Number.parseInt(process.env.SEARCH_SERVICE_PORT ?? '3003', 10)

if (!env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

const app = buildServiceApp()
app.use('/health', healthRoutes)
app.use('/search', searchRoutes)

app.listen(Number.isNaN(port) ? 3003 : port, () => {
  console.log(`search-service running on http://localhost:${port}`)
})
