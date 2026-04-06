const port = Number.parseInt(process.env.PORT ?? '3000', 10)

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: Number.isNaN(port) ? 3000 : port,
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS ?? '',
}
