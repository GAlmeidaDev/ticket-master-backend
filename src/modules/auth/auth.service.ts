import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { pool } from '../../db/pool.js'

type Session = {
  token: string
  email: string
  name: string
  createdAt: string
}

export class AuthService {
  private readonly sessions = new Map<string, Session>()

  async login(email: string, password: string) {
    const result = await pool.query<{
      email: string
      password_hash: string
      name: string
    }>(
      `SELECT email, password_hash, name FROM users WHERE lower(email) = lower($1)`,
      [email.trim()],
    )

    if (result.rowCount === 0) {
      return { ok: false as const }
    }

    const row = result.rows[0]
    if (!bcrypt.compareSync(password, row.password_hash)) {
      return { ok: false as const }
    }

    const token = randomUUID()
    this.sessions.set(token, {
      token,
      email: row.email.toLowerCase(),
      name: row.name,
      createdAt: new Date().toISOString(),
    })

    return {
      ok: true as const,
      token,
      user: {
        email: row.email,
        name: row.name,
      },
    }
  }

  async register(email: string, password: string, name: string) {
    if (password.length < 6) {
      return { ok: false as const, reason: 'WEAK_PASSWORD' as const }
    }

    const hash = bcrypt.hashSync(password, 10)
    const normalizedEmail = email.trim().toLowerCase()

    try {
      await pool.query(
        `INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3)`,
        [normalizedEmail, hash, name.trim()],
      )
    } catch (error: unknown) {
      const code = error as { code?: string }
      if (code.code === '23505') {
        return { ok: false as const, reason: 'EMAIL_TAKEN' as const }
      }
      throw error
    }

    return this.login(normalizedEmail, password)
  }

  getUserByToken(token: string) {
    const session = this.sessions.get(token)
    if (!session) {
      return null
    }

    return {
      email: session.email,
      name: session.name,
    }
  }

  revokeToken(token: string) {
    this.sessions.delete(token)
  }
}

export const authService = new AuthService()
