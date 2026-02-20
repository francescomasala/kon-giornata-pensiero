import { PrismaClient } from '@prisma/client'
import { randomUUID } from 'node:crypto'

const prisma = new PrismaClient()

const initialTags = [
  {
    id: randomUUID(),
    title: 'Tappa 1',
    question: 'Qual e la parola chiave del luogo?',
    expectedAnswer: 'lanterna'
  },
  {
    id: randomUUID(),
    title: 'Tappa 2',
    question: 'Quante stelle ci sono sul simbolo?',
    expectedAnswer: '5'
  },
  {
    id: randomUUID(),
    title: 'Tappa 3',
    question: null,
    expectedAnswer: null
  }
]

async function main() {
  for (const tag of initialTags) {
    await prisma.tag.upsert({
      where: { id: tag.id },
      update: {
        title: tag.title,
        question: tag.question,
        expectedAnswer: tag.expectedAnswer
      },
      create: tag
    })
  }

  console.log('Seed completato con', initialTags.length, 'tag di esempio.')
  console.log('UUID disponibili:')
  for (const tag of initialTags) {
    console.log(`- ${tag.title}: ${tag.id}`)
  }
}

main()
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
