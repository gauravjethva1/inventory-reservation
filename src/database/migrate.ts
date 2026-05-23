import logger from '@/config/logger.js'
import { pool } from '@/config/postgres.js'
import fs from 'fs'
import path from 'path'

const MIGRATIONS_TABLE = 'schema_migrations'

const migrationsPath = path.join(process.cwd(), 'src/database/migrations')

const createMigrationsTable = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS ${MIGRATIONS_TABLE} (
      id SERIAL PRIMARY KEY,
      filename VARCHAR(255) NOT NULL UNIQUE,
      executed_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `)
}

const getExecutedMigrations = async (): Promise<string[]> => {
  const result = await pool.query(`
    SELECT filename
    FROM ${MIGRATIONS_TABLE}
    ORDER BY id ASC;
  `)

  return result.rows.map((row) => row.filename)
}

const runMigration = async (filename: string) => {
  const filePath = path.join(migrationsPath, filename)

  const sql = fs.readFileSync(filePath, 'utf-8')

  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    logger.info(`Running migration: ${filename}`)

    await client.query(sql)

    await client.query(
      `
      INSERT INTO ${MIGRATIONS_TABLE}(filename)
      VALUES($1)
    `,
      [filename]
    )

    await client.query('COMMIT')

    logger.info(`Migration completed: ${filename}`)
  } catch (error: any) {
    await client.query('ROLLBACK')

    logger.error(`Migration failed: ${filename}`, {
      error: error.message,
      stack: error.stack
    })

    throw error
  } finally {
    client.release()
  }
}

const migrate = async () => {
  try {
    logger.info('Starting database migrations')

    await createMigrationsTable()

    const executedMigrations = await getExecutedMigrations()

    const allMigrationFiles = fs
      .readdirSync(migrationsPath)
      .filter((file) => file.endsWith('.sql'))
      .sort()

    const pendingMigrations = allMigrationFiles.filter(
      (file) => !executedMigrations.includes(file)
    )

    if (pendingMigrations.length === 0) {
      logger.info('No pending migrations')
      process.exit(0)
    }

    logger.info(`Pending migrations count: ${pendingMigrations.length}`)

    for (const migration of pendingMigrations) {
      await runMigration(migration)
    }

    logger.info('All migrations completed successfully')

    process.exit(0)
  } catch (error: any) {
    logger.error('Migration process failed', {
      error: error.message,
      stack: error.stack
    })

    process.exit(1)
  }
}

migrate()
