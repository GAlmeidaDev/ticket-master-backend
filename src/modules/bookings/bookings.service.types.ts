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
