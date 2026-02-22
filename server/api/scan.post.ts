import { prisma } from '../utils/prisma'

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default defineEventHandler(async (event) => {
  const body = await readBody<{ playerId?: string; uuid?: string }>(event)
  const playerId = body.playerId || ''
  const uuid = (body.uuid || '').trim().toLowerCase()

  if (!playerId || !uuidRegex.test(uuid)) {
    throw createError({ statusCode: 400, statusMessage: 'Dati di scansione non validi' })
  }

  const player = await prisma.player.findUnique({ where: { id: playerId }, select: { id: true } })
  if (!player) {
    throw createError({ statusCode: 404, statusMessage: 'Giocatore non trovato' })
  }

  const tag = await prisma.tag.upsert({
    where: { id: uuid },
    update: {},
    create: {
      id: uuid,
      title: `Tag ${uuid.slice(0, 8)}`
    },
    select: {
      id: true,
      title: true,
      question: true,
      expectedAnswer: true
    }
  })

  const current = await prisma.progress.findUnique({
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

  const shouldPassImmediately = !tag.expectedAnswer

  if (!current) {
    await prisma.progress.create({
      data: {
        playerId,
        tagId: uuid,
        passedAt: shouldPassImmediately ? new Date() : null
      }
    })
  } else if (shouldPassImmediately && !current.passedAt) {
    await prisma.progress.update({
      where: {
        playerId_tagId: {
          playerId,
          tagId: uuid
        }
      },
      data: {
        passedAt: new Date()
      }
    })
  }

  return {
    tag: {
      id: tag.id,
      title: tag.title,
      question: tag.question,
      requiresAnswer: Boolean(tag.expectedAnswer)
    },
    passed: shouldPassImmediately || Boolean(current?.passedAt)
  }
})
