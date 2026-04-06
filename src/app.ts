import { healthRoutes } from './modules/health/health.routes.js'
import { eventRoutes } from './modules/events/events.routes.js'
import { bookingRoutes } from './modules/bookings/bookings.routes.js'

export function buildApp() {
  return {
    name: 'ticket-master-backend',
    routes: [healthRoutes, eventRoutes, bookingRoutes],
  }
}
