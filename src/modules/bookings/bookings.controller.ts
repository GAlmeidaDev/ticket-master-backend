import type { Request, Response } from 'express'
import { bookingsService } from './bookings.service.js'

type ReserveBody = {
  eventId?: string
  quantity?: number
  userEmail?: string
}

export function createBooking(req: Request, res: Response) {
  const body = req.body as ReserveBody
  const eventId = body.eventId?.trim()
  const quantity = body.quantity
  const userEmail = body.userEmail?.trim().toLowerCase()

  if (!eventId || !userEmail || typeof quantity !== 'number') {
    return res.status(400).json({
      message: 'eventId, quantity and userEmail are required',
    })
  }

  const result = bookingsService.create({
    eventId,
    quantity,
    userEmail,
  })

  if (!result.ok) {
    if (result.reason === 'EVENT_NOT_FOUND') {
      return res.status(404).json({ message: 'Event not found' })
    }

    if (result.reason === 'INSUFFICIENT_TICKETS') {
      return res.status(409).json({ message: 'Not enough tickets available' })
    }

    return res.status(400).json({ message: 'Invalid quantity' })
  }

  return res.status(201).json(result.booking)
}

export function listBookings(_req: Request, res: Response) {
  return res.json({
    total: bookingsService.list().length,
    items: bookingsService.list(),
  })
}
