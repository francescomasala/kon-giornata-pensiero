import { createAdminToken } from '../../utils/admin'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const body = await readBody<{ password?: string }>(event)

  if (!body.password || body.password !== config.adminPassword) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Password admin non corretta'
    })
  }

  setCookie(event, 'kt_admin', createAdminToken(event), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8
  })

  return { ok: true }
})
