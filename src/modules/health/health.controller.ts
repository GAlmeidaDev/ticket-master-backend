import type { Request, Response } from 'express'
import { pool } from '../../db/pool.js'

export async function getHealth(_req: Request, res: Response) {
  let database: 'up' | 'down' = 'down'
  try {
    await pool.query('SELECT 1')
    database = 'up'
  } catch {
    database = 'down'
  }

  return res.json({
    ok: true,
    service: 'ticket-master-backend',
    database,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(0)),
  })
}
