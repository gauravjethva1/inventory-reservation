import { Pool, PoolClient } from 'pg'
import dotenv from 'dotenv'
import logger from './logger.js'

dotenv.config()

/**
 * ======================================================
 * PostgreSQL Pool Configuration
 * ======================================================
 *
 * IMPORTANT:
 * Application connects to PgBouncer
 * NOT directly to PostgreSQL
 *
 * Example:
 * postgresql://postgres:postgres@pgbouncer:6432/inventory_db
 *
 * ======================================================
 */

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,

  /**
   * Max connections from app → PgBouncer
   */
  max: 20,

  /**
   * Close idle clients after 30 sec
   */
  idleTimeoutMillis: 30000,

  /**
   * Timeout if connection unavailable
   */
  connectionTimeoutMillis: 5000
})

/**
 * ======================================================
 * Database Connection Events
 * ======================================================
 */

pool.on('connect', () => {
  logger.info('✅ PostgreSQL connected')
})

pool.on('error', (error) => {
  logger.error('❌ PostgreSQL pool error', {
    error: error.message,
    stack: error.stack
  })
})

export const checkDatabaseConnection = async () => {
  try {
    const client = await pool.connect()

    await client.query('SELECT 1')

    client.release()

    return true
  } catch (error: any) {
    logger.error('❌ Database health check failed', {
      error: error.message
    })

    return false
  }
}

export const withTransaction = async <T>(
  callback: (client: PoolClient) => Promise<T>
): Promise<T> => {
  const client = await pool.connect()

  try {
    await client.query('BEGIN')

    const result = await callback(client)

    await client.query('COMMIT')

    return result
  } catch (error) {
    await client.query('ROLLBACK')

    throw error
  } finally {
    client.release()
  }
}
