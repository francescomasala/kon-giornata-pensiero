import { prisma } from '../utils/prisma'

function normalizeAlias(value: string | undefined) {
  const fallback = `Scout-${Math.floor(1000 + Math.random() * 9000)}`
  if (!value) {
    return fallback
  }

  const cleaned = value.replace(/[^a-zA-Z0-9 _-]/g, '').trim().slice(0, 24)

  return cleaned || fallback
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{ alias?: string }>(event)
  const alias = normalizeAlias(body?.alias)

  const player = await prisma.player.create({
    data: { alias },
    select: {
      id: true,
      alias: true,
      createdAt: true
    }
  })

  return player
})
