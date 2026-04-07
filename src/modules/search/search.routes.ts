import { Router } from 'express'
import { validate } from '../../lib/validation.js'
import { searchEvents } from './search.controller.js'
import { searchQuerySchema } from './search.validation.js'

export const searchRoutes = Router()

searchRoutes.get('/', validate({ query: searchQuerySchema }), searchEvents)
