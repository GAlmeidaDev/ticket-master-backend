import type { Request, Response } from 'express'
import { authService } from './auth.service.js'

type LoginBody = {
  email?: string
  password?: string
}

export function login(req: Request, res: Response) {
  const body = req.body as LoginBody
  const email = body.email?.trim()
  const password = body.password?.trim()

  if (!email || !password) {
    return res.status(400).json({
      message: 'email and password are required',
    })
  }

  const result = authService.login(email, password)
  if (!result.ok) {
    return res.status(401).json({
      message: 'Invalid credentials',
    })
  }

  return res.json(result)
}

export function me(req: Request, res: Response) {
  const user = res.locals.user as { email: string } | undefined

  if (!user) {
    return res.status(401).json({
      message: 'Unauthorized',
    })
  }

  return res.json({
    user,
  })
}
