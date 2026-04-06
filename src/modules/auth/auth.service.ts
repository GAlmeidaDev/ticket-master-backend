import { randomUUID } from 'node:crypto'

type Session = {
  token: string
  email: string
  createdAt: string
}

const USERS = [
  {
    email: 'admin@ticketmaster.dev',
    password: '123456',
    name: 'Admin User',
  },
]

export class AuthService {
  private readonly sessions = new Map<string, Session>()

  login(email: string, password: string) {
    const user = USERS.find(
      (item) =>
        item.email.toLowerCase() === email.toLowerCase() &&
        item.password === password,
    )

    if (!user) {
      return { ok: false as const }
    }

    const token = randomUUID()
    this.sessions.set(token, {
      token,
      email: user.email,
      createdAt: new Date().toISOString(),
    })

    return {
      ok: true as const,
      token,
      user: {
        email: user.email,
        name: user.name,
      },
    }
  }

  getUserByToken(token: string) {
    const session = this.sessions.get(token)
    if (!session) {
      return null
    }

    return {
      email: session.email,
    }
  }
}

export const authService = new AuthService()
