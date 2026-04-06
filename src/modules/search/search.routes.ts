import { Router } from 'express'
import { searchEvents } from './search.controller.js'

export const searchRoutes = Router()

searchRoutes.get('/', searchEvents)
