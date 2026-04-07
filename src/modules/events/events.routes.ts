import { Router } from 'express'
import { validate } from '../../lib/validation.js'
import { getEventById, getEventSeats, listEvents } from './events.controller.js'
import { eventParamsSchema, listEventsQuerySchema } from './events.validation.js'

export const eventRoutes = Router()

eventRoutes.get('/', validate({ query: listEventsQuerySchema }), listEvents)
eventRoutes.get('/:eventId/seats', validate({ params: eventParamsSchema }), getEventSeats)
eventRoutes.get('/:eventId', validate({ params: eventParamsSchema }), getEventById)
