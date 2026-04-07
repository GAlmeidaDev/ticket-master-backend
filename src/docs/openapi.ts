export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'Ticket Master Backend API',
    version: '0.1.0',
    description: 'Initial API for events and booking flow.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local development server',
    },
  ],
  tags: [
    { name: 'Auth' },
    { name: 'Health' },
    { name: 'Search' },
    { name: 'Events' },
    { name: 'Bookings' },
  ],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register and receive bearer token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'name'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 6 },
                  name: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Registered and authenticated' },
          '400': { description: 'Invalid payload' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login and get bearer token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Authenticated' },
          '401': { description: 'Invalid credentials' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': { description: 'Authenticated user' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Invalidate current session token',
        security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Logged out' },
          '401': { description: 'Unauthorized' },
        },
      },
    },
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Health check',
        responses: {
          '200': {
            description: 'Service is healthy; includes database connectivity',
          },
        },
      },
    },
    '/search': {
      get: {
        tags: ['Search'],
        summary: 'Search events (gateway-style filters)',
        parameters: [
          {
            in: 'query',
            name: 'term',
            schema: { type: 'string' },
            description: 'Text in title or genre',
          },
          {
            in: 'query',
            name: 'location',
            schema: { type: 'string' },
            description: 'City or venue',
          },
          {
            in: 'query',
            name: 'type',
            schema: { type: 'string' },
            description: 'Genre filter',
          },
          {
            in: 'query',
            name: 'date',
            schema: { type: 'string', format: 'date' },
            description: 'Exact event date YYYY-MM-DD',
          },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
            description: 'Page size',
          },
          {
            in: 'query',
            name: 'offset',
            schema: { type: 'integer', minimum: 0, default: 0 },
            description: 'Skip rows',
          },
        ],
        responses: {
          '200': { description: 'Partial event list' },
        },
      },
    },
    '/events': {
      get: {
        tags: ['Events'],
        summary: 'List events',
        parameters: [
          {
            in: 'query',
            name: 'q',
            schema: { type: 'string' },
            required: false,
            description: 'Text search by title, city, venue or genre',
          },
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
          },
          {
            in: 'query',
            name: 'offset',
            schema: { type: 'integer', minimum: 0, default: 0 },
          },
        ],
        responses: {
          '200': {
            description: 'Events list',
          },
        },
      },
    },
    '/events/{eventId}': {
      get: {
        tags: ['Events'],
        summary: 'Get event by id',
        parameters: [
          {
            in: 'path',
            name: 'eventId',
            schema: { type: 'string' },
            required: true,
          },
        ],
        responses: {
          '200': { description: 'Event found' },
          '404': { description: 'Event not found' },
        },
      },
    },
    '/bookings': {
      get: {
        tags: ['Bookings'],
        summary: 'List bookings',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'limit',
            schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
          },
          {
            in: 'query',
            name: 'offset',
            schema: { type: 'integer', minimum: 0, default: 0 },
          },
        ],
        responses: {
          '200': { description: 'Bookings list' },
        },
      },
    },
    '/bookings/reserve': {
      post: {
        tags: ['Bookings'],
        summary: 'Reserve tickets',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['eventId', 'quantity'],
                properties: {
                  eventId: { type: 'string', example: 'evt-1' },
                  quantity: { type: 'integer', minimum: 1, example: 2 },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Booking created' },
          '400': { description: 'Invalid payload' },
          '404': { description: 'Event not found' },
          '409': { description: 'Not enough tickets available' },
        },
      },
    },
    '/bookings/confirm': {
      put: {
        tags: ['Bookings'],
        summary: 'Confirm payment (mock)',
        description:
          'Simulated checkout. In production use Stripe on the client; never send card numbers to this API.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['bookingId'],
                properties: {
                  bookingId: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Booking confirmed' },
          '400': { description: 'Invalid payload' },
          '404': { description: 'Booking not found' },
          '409': { description: 'Already confirmed' },
        },
      },
    },
    '/bookings/cancel': {
      post: {
        tags: ['Bookings'],
        summary: 'Cancel a reserved booking (releases tickets)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['bookingId'],
                properties: {
                  bookingId: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '200': { description: 'Booking cancelled' },
          '400': { description: 'Invalid payload' },
          '404': { description: 'Booking not found' },
          '409': { description: 'Not cancellable (e.g. already paid)' },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
      },
    },
  },
} as const
