import type { Request, Response, NextFunction } from 'express'
import { authService } from './auth.service.js'

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({
      message: 'Missing Bearer token',
    })
  }

  const token = authHeader.slice('Bearer '.length).trim()
  const user = authService.getUserByToken(token)
  if (!user) {
    return res.status(401).json({
      message: 'Invalid token',
    })
  }

  res.locals.user = user
  res.locals.bearerToken = token
  return next()
}
