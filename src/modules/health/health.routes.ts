import { getHealth } from './health.controller.js'

export const healthRoutes = {
  basePath: '/health',
  handlers: {
    getHealth,
  },
}
