import { listEvents } from './events.controller.js'

export const eventRoutes = {
  basePath: '/events',
  handlers: {
    listEvents,
  },
}
