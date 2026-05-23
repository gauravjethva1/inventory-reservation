import crypto from 'node:crypto'

import { pool } from '@/config/postgres.js'
import logger from '@/config/logger.js'

import {
  createIdempotencyRecord,
  createReservation,
  deductWalletBalance,
  getExistingIdempotencyRecord,
  getItemByIdForUpdate,
  getUserByIdForUpdate,
  reserveStock
} from '@/repositories/reservation.repository.js'

import { ReservationStatus } from '@/types/database.types.js'

import { NotFoundError } from '@/utils/error/notFoundError.js'
import { ApiError } from '@/utils/error/apiError.js'

import { STATUS_CODES } from '@/utils/constant/statusCode.js'

export const reserveItemService = async (payload: {
  userId: number
  itemId: number
  quantity: number
  idempotencyKey: string
}) => {
  const { userId, itemId, quantity, idempotencyKey } = payload

  const client = await pool.connect()

  const requestHash = crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex')

  try {
    await client.query('BEGIN')

    /**
     * Transaction level timeout
     */
    await client.query(`SET LOCAL statement_timeout = '10s'`)

    /**
     * Deadlock timeout
     */
    await client.query(`SET LOCAL lock_timeout = '5s'`)

    /**
     * Idempotency check
     */
    const existingIdempotency = await getExistingIdempotencyRecord(
      client,
      idempotencyKey
    )

    if (existingIdempotency) {
      await client.query('ROLLBACK')

      logger.info('Duplicate request detected', {
        idempotencyKey
      })

      return existingIdempotency?.response_payload || {}
    }

    /**
     * Lock user row
     */
    const user = await getUserByIdForUpdate(client, userId)

    if (!user) {
      throw new NotFoundError('User not found')
    }

    /**
     * Lock inventory row
     */
    const item = await getItemByIdForUpdate(client, itemId)

    if (!item) {
      throw new NotFoundError('Item not found')
    }

    /**
     * Validate stock
     */
    if (item.stock < quantity) {
      throw new ApiError(
        'Insufficient stock available',
        STATUS_CODES.CONFLICT,
        'OUT_OF_STOCK'
      )
    }

    /**
     * Calculate total amount
     */
    const itemPrice = Number(item.price)

    const totalAmount = itemPrice * quantity

    /**
     * Validate wallet balance
     */
    if (Number(user.wallet_balance) < totalAmount) {
      throw new ApiError(
        'Insufficient wallet balance',
        STATUS_CODES.CONFLICT,
        'INSUFFICIENT_BALANCE'
      )
    }

    /**
     * Reserve inventory safely
     */
    await reserveStock(client, itemId, quantity)

    /**
     * Deduct wallet amount
     */
    await deductWalletBalance(client, userId, totalAmount)

    /**
     * Create reservation
     */
    const reservation = await createReservation(client, {
      userId,
      itemId,
      quantity,
      itemPrice,
      totalAmount,
      status: ReservationStatus.RESERVED,
      idempotencyKey
    })

    const response = {
      success: true,
      message: 'Inventory reserved successfully',
      data: reservation
    }

    /**
     * Store idempotency response
     */
    await createIdempotencyRecord(client, {
      idempotencyKey,
      requestHash,
      responseBody: response
    })

    await client.query('COMMIT')

    logger.info('Inventory reserved successfully', {
      reservationId: reservation.id,
      userId,
      itemId,
      quantity,
      totalAmount
    })

    return response
  } catch (error: any) {
    await client.query('ROLLBACK')

    logger.error('Reservation transaction failed', {
      error: error.message,
      stack: error.stack,
      code: error.code,
      payload
    })

    /**
     * PostgreSQL Deadlock
     */
    if (error.code === '40P01') {
      throw new ApiError(
        'Deadlock detected. Please retry request.',
        STATUS_CODES.CONFLICT,
        'DEADLOCK_DETECTED'
      )
    }

    /**
     * Query timeout
     */
    if (error.code === '57014') {
      throw new ApiError(
        'Database timeout occurred',
        STATUS_CODES.REQUEST_TIMEOUT,
        'DB_TIMEOUT'
      )
    }

    /**
     * Lock timeout
     */
    if (error.code === '55P03') {
      throw new ApiError(
        'Database resource busy. Please retry.',
        STATUS_CODES.CONFLICT,
        'LOCK_TIMEOUT'
      )
    }

    /**
     * Duplicate idempotency key
     */
    if (error.code === '23505') {
      throw new ApiError(
        'Duplicate request detected',
        STATUS_CODES.CONFLICT,
        'DUPLICATE_REQUEST'
      )
    }

    throw error
  } finally {
    client.release()
  }
}
