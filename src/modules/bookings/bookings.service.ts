import { randomUUID } from 'node:crypto'
import { eventsService } from '../events/events.service.js'

type ReserveInput = {
  eventId: string
  quantity: number
  userEmail: string
}

export type Booking = {
  id: string
  eventId: string
  quantity: number
  userEmail: string
  totalPrice: number
  status: 'reserved'
  createdAt: string
}

export class BookingsService {
  private readonly bookings: Booking[] = []

  create(input: ReserveInput) {
    const reserveResult = eventsService.reserveTickets(input.eventId, input.quantity)
    if (!reserveResult.ok) {
      return reserveResult
    }

    const booking: Booking = {
      id: randomUUID(),
      eventId: input.eventId,
      quantity: input.quantity,
      userEmail: input.userEmail,
      totalPrice: reserveResult.event.lowestPrice * input.quantity,
      status: 'reserved',
      createdAt: new Date().toISOString(),
    }

    this.bookings.push(booking)

    return {
      ok: true as const,
      booking,
    }
  }

  list() {
    return this.bookings
  }
}

export const bookingsService = new BookingsService()
