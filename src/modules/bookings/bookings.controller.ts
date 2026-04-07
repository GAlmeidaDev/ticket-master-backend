import type { Request, Response } from 'express'
import { parsePagination } from '../../lib/pagination.js'
import { bookingsService } from './bookings.service.js'

type ReserveBody = {
  eventId?: string
  seatLabels?: string[]
}

export async function createBooking(req: Request, res: Response) {
  const body = req.body as ReserveBody
  const eventId = body.eventId?.trim()
  const seatLabels = body.seatLabels
  const userEmail = (res.locals.user?.email as string | undefined)?.toLowerCase()

  if (
    !eventId ||
    !Array.isArray(seatLabels) ||
    seatLabels.length === 0
  ) {
    return res.status(400).json({
      message: 'eventId and seatLabels are required',
    })
  }
  if (!userEmail) {
    return res.status(401).json({
      message: 'Unauthorized',
    })
  }

  const result = await bookingsService.create({
    eventId,
    seatLabels,
    userEmail,
  })

  if (!result.ok) {
    if (result.reason === 'EVENT_NOT_FOUND') {
      return res.status(404).json({ message: 'Event not found' })
    }

    if (result.reason === 'INSUFFICIENT_TICKETS') {
      return res.status(409).json({ message: 'Not enough tickets available' })
    }
    if (result.reason === 'SEATS_UNAVAILABLE') {
      return res.status(409).json({ message: 'One or more seats are unavailable' })
    }

    return res.status(400).json({ message: 'Invalid seat selection' })
  }

  return res.status(201).json(result.booking)
}

export async function listBookings(req: Request, res: Response) {
  const userEmail = res.locals.user?.email as string | undefined
  if (!userEmail) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const { limit, offset } = parsePagination(req.query)
  const { items, total } = await bookingsService.listForUser(userEmail, {
    limit,
    offset,
  })
  return res.json({
    total,
    limit,
    offset,
    items,
  })
}

type ConfirmBody = {
  bookingId?: string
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

  const result = await bookingsService.confirm(bookingId, userEmail)

  if (!result.ok) {
    if (result.reason === 'BOOKING_NOT_FOUND') {
      return res.status(404).json({ message: 'Booking not found' })
    }
    if (result.reason === 'EXPIRED') {
      return res.status(409).json({ message: 'Reservation expired. Please reserve again.' })
    }
    return res.status(409).json({ message: 'Booking already confirmed' })
  }

  return res.json(result.booking)
}

type CancelBody = {
  bookingId?: string
}

export async function cancelBooking(req: Request, res: Response) {
  const userEmail = res.locals.user?.email as string | undefined
  if (!userEmail) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const body = req.body as CancelBody
  const bookingId = body.bookingId?.trim()
  if (!bookingId) {
    return res.status(400).json({ message: 'bookingId is required' })
  }

  const result = await bookingsService.cancel(bookingId, userEmail)

  if (!result.ok) {
    if (result.reason === 'BOOKING_NOT_FOUND') {
      return res.status(404).json({ message: 'Booking not found' })
    }
    return res.status(409).json({
      message: 'Only unpaid reservations can be cancelled',
    })
  }

  return res.json(result.booking)
}
