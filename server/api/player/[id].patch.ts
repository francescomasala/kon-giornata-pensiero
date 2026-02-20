import { prisma } from '../../utils/prisma'

function normalizeAlias(value: string | undefined) {
  if (!value) {
    return null
  }

  const cleaned = value.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 24)

  return cleaned || null
}

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID giocatore mancante' })
  }

  const body = await readBody<{ alias?: string }>(event)
  const alias = normalizeAlias(body.alias)

  if (!alias) {
    throw createError({ statusCode: 400, statusMessage: 'Alias non valido' })
  }

  const player = await prisma.player.update({
    where: { id },
    data: { alias },
    select: { id: true, alias: true }
  })

  return player
})
