import logger from '@/config/logger.js'
import { withTransaction } from '@/config/postgres.js'
import fs from 'node:fs/promises'
import path from 'node:path'

const seed = async () => {
  try {
    logger.info('Starting database seeding')

    const sqlFilePath = path.join(process.cwd(), 'src/database/seed/seed.sql')

    const sql = await fs.readFile(sqlFilePath, 'utf-8')

    await withTransaction(async (client) => {
      await client.query(sql)
    })

    logger.info('Database seeding completed successfully')

    process.exit(0)
  } catch (error: any) {
    logger.error('Database seeding failed', {
      error: error.message,
      stack: error.stack
    })

    process.exit(1)
  }
}

seed()
