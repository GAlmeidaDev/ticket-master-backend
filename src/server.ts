import { buildApp } from './app.js'
import { env } from './config/env.js'

const app = buildApp()

app.listen(env.PORT, () => {
  console.log(`ticket-master-backend running on http://localhost:${env.PORT}`)
})
