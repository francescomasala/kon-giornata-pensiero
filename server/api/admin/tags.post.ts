import { randomUUID } from 'node:crypto'
import { requireAdmin } from '../../utils/admin'
import { prisma } from '../../utils/prisma'

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const body = await readBody<{
    id?: string
    title?: string
    question?: string | null
    expectedAnswer?: string | null
  }>(event)

  const id = (body.id || randomUUID()).toLowerCase()
  const title = (body.title || '').trim().slice(0, 100)

  if (!uuidRegex.test(id)) {
    throw createError({ statusCode: 400, statusMessage: 'UUID non valido' })
  }

  if (!title) {
    throw createError({ statusCode: 400, statusMessage: 'Titolo obbligatorio' })
  }

  const tag = await prisma.tag.create({
    data: {
      id,
      title,
      question: (body.question || '').trim() || null,
      expectedAnswer: (body.expectedAnswer || '').trim() || null
    }
  })

  return tag
})
