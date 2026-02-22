import { prisma } from '../utils/prisma'

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function normalize(input: string | undefined) {
  return (input || '').trim().toLowerCase()
}

export default defineEventHandler(async (event) => {
  const body = await readBody<{
    playerId?: string
    uuid?: string
    answer?: string
  }>(event)

  const playerId = body.playerId || ''
  const uuid = (body.uuid || '').trim().toLowerCase()
  const answer = normalize(body.answer)

  if (!playerId || !uuidRegex.test(uuid)) {
    throw createError({ statusCode: 400, statusMessage: 'Richiesta non valida' })
  }

  const [player, tag] = await Promise.all([
    prisma.player.findUnique({ where: { id: playerId }, select: { id: true } }),
    prisma.tag.findUnique({ where: { id: uuid } })
  ])

  if (!player) {
    throw createError({ statusCode: 404, statusMessage: 'Giocatore non trovato' })
  }

  if (!tag) {
    throw createError({ statusCode: 404, statusMessage: 'Tag non trovato' })
  }

  const expected = normalize(tag.expectedAnswer || undefined)
  const correct = !expected || answer === expected

  const existing = await prisma.progress.findUnique({
    where: {
      playerId_tagId: {
        playerId,
        tagId: uuid
      }
    },
    select: {
      passedAt: true
    }
  })

  const nextPassedAt = existing?.passedAt || (correct ? new Date() : null)

  const progress = existing
    ? await prisma.progress.update({
        where: {
          playerId_tagId: {
            playerId,
            tagId: uuid
          }
        },
        data: {
          lastAnswer: body.answer || null,
          passedAt: nextPassedAt
        },
        select: {
          passedAt: true
        }
      })
    : await prisma.progress.create({
        data: {
          playerId,
          tagId: uuid,
          lastAnswer: body.answer || null,
          passedAt: nextPassedAt
        },
        select: {
          passedAt: true
        }
      })

  return {
    correct,
    passed: Boolean(progress.passedAt)
  }
})
