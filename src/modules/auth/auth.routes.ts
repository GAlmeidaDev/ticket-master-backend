import { Router } from 'express'
import { login, me } from './auth.controller.js'
import { requireAuth } from './auth.middleware.js'

export const authRoutes = Router()

authRoutes.post('/login', login)
authRoutes.get('/me', requireAuth, me)
