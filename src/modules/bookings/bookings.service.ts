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
  status: 'reserved' | 'confirmed'
  createdAt: string
  confirmedAt?: string
  paymentLast4?: string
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

  listForUser(userEmail: string) {
    const email = userEmail.toLowerCase()
    return this.bookings.filter((b) => b.userEmail === email)
  }

  confirm(
    bookingId: string,
    userEmail: string,
    paymentDetails?: { cardLast4?: string },
  ) {
    const email = userEmail.toLowerCase()
    const booking = this.bookings.find(
      (b) => b.id === bookingId && b.userEmail === email,
    )
    if (!booking) {
      return { ok: false as const, reason: 'BOOKING_NOT_FOUND' as const }
    }
    if (booking.status !== 'reserved') {
      return { ok: false as const, reason: 'ALREADY_CONFIRMED' as const }
    }

    const last4 = paymentDetails?.cardLast4?.replace(/\D/g, '').slice(-4)
    booking.status = 'confirmed'
    booking.confirmedAt = new Date().toISOString()
    if (last4 && last4.length === 4) {
      booking.paymentLast4 = last4
    }

    return { ok: true as const, booking }
  }
}

export const bookingsService = new BookingsService()
