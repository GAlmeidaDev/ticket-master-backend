import 'dotenv/config'
import cors from 'cors'
import express from 'express'
import swaggerUi from 'swagger-ui-express'
import { env } from '../config/env.js'
import { openApiDocument } from '../docs/openapi.js'

const app = express()
const port = Number.parseInt(process.env.API_GATEWAY_PORT ?? '3000', 10)
const eventBase = process.env.EVENT_SERVICE_URL ?? 'http://localhost:3001'
const bookingBase = process.env.BOOKING_SERVICE_URL ?? 'http://localhost:3002'
const searchBase = process.env.SEARCH_SERVICE_URL ?? 'http://localhost:3003'

function corsOrigin(): true | string[] {
  const raw = env.ALLOWED_ORIGINS.trim()
  if (!raw) return true
  return raw.split(',').map((s) => s.trim()).filter(Boolean)
}

app.use(cors({ origin: corsOrigin() }))
app.use(express.json())
app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument))

app.get('/health', async (_req, res) => {
  const checks = await Promise.allSettled([
    fetch(`${eventBase}/health`),
    fetch(`${bookingBase}/health`),
    fetch(`${searchBase}/health`),
  ])
  const ok = checks.every((c) => c.status === 'fulfilled')
  return res.status(ok ? 200 : 503).json({
    ok,
    services: {
      event: checks[0].status === 'fulfilled',
      booking: checks[1].status === 'fulfilled',
      search: checks[2].status === 'fulfilled',
    },
  })
})

async function proxy(
  req: express.Request,
  res: express.Response,
  baseUrl: string,
  stripPrefix: string,
) {
  const path = req.originalUrl.startsWith(stripPrefix)
    ? req.originalUrl.slice(stripPrefix.length)
    : req.originalUrl
  const target = `${baseUrl}${stripPrefix}${path}`

  const headers: Record<string, string> = {}
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string' && k.toLowerCase() !== 'host') headers[k] = v
  }

  const response = await fetch(target, {
    method: req.method,
    headers,
    body:
      req.method === 'GET' || req.method === 'HEAD'
        ? undefined
        : JSON.stringify(req.body ?? {}),
  })
  const text = await response.text()

  for (const [k, v] of response.headers.entries()) {
    if (k.toLowerCase() === 'content-length') continue
    res.setHeader(k, v)
  }
  res.status(response.status).send(text)
}

app.use('/events', (req, res) => proxy(req, res, eventBase, '/events'))
app.use('/search', (req, res) => proxy(req, res, searchBase, '/search'))
app.use('/bookings', (req, res) => proxy(req, res, bookingBase, '/bookings'))
app.use('/auth', (req, res) => proxy(req, res, bookingBase, '/auth'))

app.listen(Number.isNaN(port) ? 3000 : port, () => {
  console.log(`api-gateway running on http://localhost:${port}`)
})
