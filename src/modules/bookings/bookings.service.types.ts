export type Booking = {
  id: string
  eventId: string
  quantity: number
  userEmail: string
  totalPrice: number
  status: 'reserved' | 'confirmed'
  createdAt: string
  confirmedAt?: string
  /** Last digits of masked card for display (e.g. from Stripe), optional */
  cardSuffix?: string
}
