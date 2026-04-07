import 'dotenv/config'
import { env } from '../config/env.js'
import { migrate } from '../db/migrate.js'

if (!env.DATABASE_URL) {
  console.error('DATABASE_URL is not set')
  process.exit(1)
}

await migrate()
console.log('migrations finished')
