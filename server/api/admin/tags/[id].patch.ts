import { requireAdmin } from '../../../utils/admin'
import { prisma } from '../../../utils/prisma'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const id = getRouterParam(event, 'id')

  if (!id) {
    throw createError({ statusCode: 400, statusMessage: 'ID mancante' })
  }

  const body = await readBody<{
    title?: string
    question?: string | null
    expectedAnswer?: string | null
  }>(event)

  const title = body.title?.trim()

  const tag = await prisma.tag.update({
    where: { id },
    data: {
      ...(title ? { title: title.slice(0, 100) } : {}),
      question:
        body.question !== undefined
          ? (body.question || '').trim() || null
          : undefined,
      expectedAnswer:
        body.expectedAnswer !== undefined
          ? (body.expectedAnswer || '').trim() || null
          : undefined
    }
  })

  return tag
})
