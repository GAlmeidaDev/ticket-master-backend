import type { Request, Response } from 'express'
import { authService } from './auth.service.js'

type LoginBody = {
  email?: string
  password?: string
}

export async function login(req: Request, res: Response) {
  const body = req.body as LoginBody
  const email = body.email?.trim()
  const password = body.password?.trim()

  if (!email || !password) {
    return res.status(400).json({
      message: 'email and password are required',
    })
  }

  const result = await authService.login(email, password)
  if (!result.ok) {
    return res.status(401).json({
      message: 'Invalid credentials',
    })
  }

  return res.json(result)
}

type RegisterBody = {
  email?: string
  password?: string
  name?: string
}

export async function register(req: Request, res: Response) {
  const body = req.body as RegisterBody
  const email = body.email?.trim()
  const password = body.password?.trim()
  const name = body.name?.trim()

  if (!email || !password || !name) {
    return res.status(400).json({
      message: 'email, password and name are required',
    })
  }

  const result = await authService.register(email, password, name)
  if (!result.ok) {
    const reason = 'reason' in result ? result.reason : undefined
    if (reason === 'EMAIL_TAKEN') {
      return res.status(409).json({ message: 'Email already registered' })
    }
    return res.status(400).json({ message: 'Password must be at least 6 characters' })
  }

  return res.status(201).json(result)
}

export function logout(req: Request, res: Response) {
  const token = res.locals.bearerToken as string | undefined
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  authService.revokeToken(token)
  return res.status(204).send()
}

export function me(req: Request, res: Response) {
  const user = res.locals.user as { email: string; name: string } | undefined

  if (!user) {
    return res.status(401).json({
      message: 'Unauthorized',
    })
  }

  return res.json({
    user,
  })
}
