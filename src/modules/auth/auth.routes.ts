import { Router } from 'express'
import { login, logout, me, register } from './auth.controller.js'
import { validate } from '../../lib/validation.js'
import { requireAuth } from './auth.middleware.js'
import { loginSchema, registerSchema } from './auth.validation.js'

export const authRoutes = Router()

authRoutes.post('/register', validate({ body: registerSchema }), register)
authRoutes.post('/login', validate({ body: loginSchema }), login)
authRoutes.post('/logout', requireAuth, logout)
authRoutes.get('/me', requireAuth, me)
