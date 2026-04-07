import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import { env } from '../config/env.js'
import { errorHandler } from '../middleware/errorHandler.js'

function corsOrigin(): true | string[] {
  const raw = env.ALLOWED_ORIGINS.trim()
  if (!raw) return true
  return raw.split(',').map((s) => s.trim()).filter(Boolean)
}

export function buildServiceApp() {
  const app = express()
  app.set('trust proxy', 1)
  app.use(cors({ origin: corsOrigin() }))
  app.use(express.json())
  app.use(
    rateLimit({
      windowMs: 60_000,
      max: 300,
      standardHeaders: true,
      legacyHeaders: false,
    }),
  )
  app.use(errorHandler)
  return app
}
