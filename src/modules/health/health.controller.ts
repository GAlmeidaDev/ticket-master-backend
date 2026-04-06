import type { Request, Response } from 'express'

export function getHealth(_req: Request, res: Response) {
  return res.json({
    ok: true,
    service: 'ticket-master-backend',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Number(process.uptime().toFixed(0)),
  })
}
