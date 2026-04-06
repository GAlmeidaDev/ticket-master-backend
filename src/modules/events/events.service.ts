import type { EventItem } from './events.types.js'

const seedEvents: EventItem[] = [
  {
    id: 'evt-1',
    title: 'Rock in Rio Warmup',
    venue: 'Arena Sul',
    city: 'Sao Paulo',
    date: '2026-05-12',
    genre: 'Rock',
    lowestPrice: 120,
    availableTickets: 58,
  },
  {
    id: 'evt-2',
    title: 'Samba de Rua',
    venue: 'Praca Central',
    city: 'Rio de Janeiro',
    date: '2026-05-22',
    genre: 'Samba',
    lowestPrice: 80,
    availableTickets: 92,
  },
  {
    id: 'evt-3',
    title: 'Jazz Nights',
    venue: 'Teatro Aurora',
    city: 'Belo Horizonte',
    date: '2026-06-02',
    genre: 'Jazz',
    lowestPrice: 95,
    availableTickets: 44,
  },
  {
    id: 'evt-4',
    title: 'Eletronica na Praia',
    venue: 'Beach Stage',
    city: 'Florianopolis',
    date: '2026-06-11',
    genre: 'Eletronica',
    lowestPrice: 140,
    availableTickets: 29,
  },
]

export class EventsService {
  private readonly events: EventItem[] = [...seedEvents]

  list(search?: string) {
    if (!search) {
      return this.events
    }

    const query = search.trim().toLowerCase()
    if (!query) {
      return this.events
    }

    return this.events.filter(
      (event) =>
        event.title.toLowerCase().includes(query) ||
        event.city.toLowerCase().includes(query) ||
        event.venue.toLowerCase().includes(query) ||
        event.genre.toLowerCase().includes(query),
    )
  }

  findById(eventId: string) {
    return this.events.find((event) => event.id === eventId)
  }

  reserveTickets(eventId: string, quantity: number) {
    const event = this.findById(eventId)
    if (!event) {
      return { ok: false as const, reason: 'EVENT_NOT_FOUND' as const }
    }

    if (quantity <= 0 || !Number.isInteger(quantity)) {
      return { ok: false as const, reason: 'INVALID_QUANTITY' as const }
    }

    if (event.availableTickets < quantity) {
      return { ok: false as const, reason: 'INSUFFICIENT_TICKETS' as const }
    }

    event.availableTickets -= quantity

    return { ok: true as const, event }
  }
}

export const eventsService = new EventsService()
