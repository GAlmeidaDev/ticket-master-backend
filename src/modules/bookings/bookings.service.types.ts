export type Booking = {
  id: string
  eventId: string
  quantity: number
  userEmail: string
  totalPrice: number
  status: 'reserved' | 'confirmed' | 'cancelled'
  createdAt: string
  expiresAt?: string
  confirmedAt?: string
  /** Last digits of masked card for display (e.g. from Stripe), optional */
  cardSuffix?: string
  /** Present when listing bookings (joined from events) */
  eventTitle?: string
  seatLabels: string[]
}
