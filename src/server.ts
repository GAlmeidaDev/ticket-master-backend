import 'dotenv/config'
import { buildApp } from './app.js'
import { env } from './config/env.js'
import { migrate } from './db/migrate.js'

if (!env.DATABASE_URL) {
  console.error(
    'DATABASE_URL is not set. Copy .env.example to .env, start Postgres (docker compose up -d), then run again.',
  )
  process.exit(1)
}

const app = buildApp()

await migrate()

app.listen(env.PORT, () => {
  console.log(`ticket-master-backend running on http://localhost:${env.PORT}`)
})
