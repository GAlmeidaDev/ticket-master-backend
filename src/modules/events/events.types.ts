export type EventGenre = 'Rock' | 'Samba' | 'Jazz' | 'Eletronica'

export type EventItem = {
  id: string
  title: string
  venue: string
  city: string
  date: string
  genre: EventGenre
  lowestPrice: number
  availableTickets: number
}

export type EventSeat = {
  label: string
  status: 'available' | 'reserved' | 'confirmed'
}
