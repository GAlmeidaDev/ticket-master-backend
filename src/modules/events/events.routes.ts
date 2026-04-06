import { Router } from 'express'
import { getEventById, listEvents } from './events.controller.js'

export const eventRoutes = Router()

eventRoutes.get('/', listEvents)
eventRoutes.get('/:eventId', getEventById)
