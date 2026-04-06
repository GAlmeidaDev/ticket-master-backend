import type { Request, Response } from 'express'
import { bookingsService } from './bookings.service.js'

type ReserveBody = {
  eventId?: string
  quantity?: number
}

export async function createBooking(req: Request, res: Response) {
  const body = req.body as ReserveBody
  const eventId = body.eventId?.trim()
  const quantity = body.quantity
  const userEmail = (res.locals.user?.email as string | undefined)?.toLowerCase()

  if (!eventId || typeof quantity !== 'number') {
    return res.status(400).json({
      message: 'eventId and quantity are required',
    })
  }
  if (!userEmail) {
    return res.status(401).json({
      message: 'Unauthorized',
    })
  }

  const result = await bookingsService.create({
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

export async function listBookings(_req: Request, res: Response) {
  const userEmail = res.locals.user?.email as string | undefined
  if (!userEmail) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const items = await bookingsService.listForUser(userEmail)
  return res.json({
    total: items.length,
    items,
  })
}

type ConfirmBody = {
  bookingId?: string
  paymentDetails?: {
    cardLast4?: string
  }
}

export async function confirmBooking(req: Request, res: Response) {
  const userEmail = res.locals.user?.email as string | undefined
  if (!userEmail) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const body = req.body as ConfirmBody
  const bookingId = body.bookingId?.trim()
  if (!bookingId) {
    return res.status(400).json({ message: 'bookingId is required' })
  }

  const result = await bookingsService.confirm(
    bookingId,
    userEmail,
    body.paymentDetails,
  )

  if (!result.ok) {
    if (result.reason === 'BOOKING_NOT_FOUND') {
      return res.status(404).json({ message: 'Booking not found' })
    }
    return res.status(409).json({ message: 'Booking already confirmed' })
  }

  return res.json(result.booking)
}
