import { requireAdmin } from '../../utils/admin'
import { prisma } from '../../utils/prisma'

export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const tags = await prisma.tag.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      title: true,
      question: true,
      expectedAnswer: true,
      createdAt: true,
      _count: {
        select: {
          progresses: true
        }
      }
    }
  })

  return tags.map((tag) => ({
    ...tag,
    scans: tag._count.progresses
  }))
})
