import { createHash, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

function tokenFromPassword(password: string, salt: string) {
  return createHash('sha256').update(`${password}:${salt}`).digest('hex')
}

function safeCompare(a: string, b: string) {
  if (a.length !== b.length) {
    return false
  }

  return timingSafeEqual(Buffer.from(a), Buffer.from(b))
}

export function isAdmin(event: H3Event) {
  const config = useRuntimeConfig(event)
  const cookie = getCookie(event, 'kt_admin') || ''
  const expected = tokenFromPassword(config.adminPassword, config.adminTokenSalt)

  return safeCompare(cookie, expected)
}

export function requireAdmin(event: H3Event) {
  if (!isAdmin(event)) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Admin non autenticato'
    })
  }
}

export function createAdminToken(event: H3Event) {
  const config = useRuntimeConfig(event)
  return tokenFromPassword(config.adminPassword, config.adminTokenSalt)
}
