import { prisma } from '../utils/prisma'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const playerId = typeof query.playerId === 'string' ? query.playerId : ''

  if (!playerId) {
    throw createError({ statusCode: 400, statusMessage: 'playerId mancante' })
  }

  const player = await prisma.player.findUnique({
    where: { id: playerId },
    select: {
      id: true,
      alias: true
    }
  })

  if (!player) {
    throw createError({ statusCode: 404, statusMessage: 'Giocatore non trovato' })
  }

  const [tags, progresses, players] = await Promise.all([
    prisma.tag.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        title: true,
        question: true,
        expectedAnswer: true
      }
    }),
    prisma.progress.findMany({
      where: { playerId },
      select: {
        tagId: true,
        discoveredAt: true,
        passedAt: true
      }
    }),
    prisma.player.findMany({
      orderBy: { createdAt: 'asc' },
      select: {
        alias: true,
        progresses: {
          select: {
            passedAt: true
          }
        }
      }
    })
  ])

  const progressByTag = new Map(progresses.map((item) => [item.tagId, item]))

  const tagsState = tags.map((tag) => {
    const progress = progressByTag.get(tag.id)

    return {
      id: tag.id,
      title: tag.title,
      question: tag.question,
      requiresAnswer: Boolean(tag.expectedAnswer),
      discovered: Boolean(progress),
      passed: Boolean(progress?.passedAt),
      discoveredAt: progress?.discoveredAt ?? null,
      passedAt: progress?.passedAt ?? null
    }
  })

  const leaderboard = players
    .map((entry) => {
      const passed = entry.progresses.filter((p) => Boolean(p.passedAt)).length
      return {
        alias: entry.alias,
        passed,
        total: tags.length
      }
    })
    .sort((a, b) => b.passed - a.passed)

  return {
    player,
    tags: tagsState,
    leaderboard
  }
})
