import { requireAdmin } from '../../utils/admin'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const [players, tagsCount] = await Promise.all([
    prisma.player.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        alias: true,
        createdAt: true,
        progresses: {
          select: {
            tagId: true,
            passedAt: true,
            discoveredAt: true
          }
        }
      }
    }),
    prisma.tag.count()
  ])

  return players.map((player) => {
    const passed = player.progresses.filter((p) => Boolean(p.passedAt)).length
    const discovered = player.progresses.length

    return {
      id: player.id,
      alias: player.alias,
      createdAt: player.createdAt,
      passed,
      discovered,
      totalTags: tagsCount
    }
  })
})
