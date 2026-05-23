import { PoolClient } from 'pg'

import { IIdempotencyKey, ReservationStatus } from '@/types/database.types.js'

export const getExistingIdempotencyRecord = async (
  client: PoolClient,
  key: string
): Promise<IIdempotencyKey | null> => {
  const result = await client.query(
    `
      SELECT *
      FROM idempotency_keys
      WHERE idempotency_key = $1
      LIMIT 1
    `,
    [key]
  )

  return result.rows[0] || null
}

export const createIdempotencyRecord = async (
  client: PoolClient,
  payload: {
    idempotencyKey: string
    requestHash: string
    responseBody: unknown
  }
) => {
  const result = await client.query(
    `
      INSERT INTO idempotency_keys (
        idempotency_key,
        request_hash,
        response_payload,
        created_at
      )
      VALUES ($1, $2, $3, NOW())
      RETURNING *
    `,
    [
      payload.idempotencyKey,
      payload.requestHash,
      JSON.stringify(payload.responseBody)
    ]
  )

  return result.rows[0]
}

export const getUserByIdForUpdate = async (
  client: PoolClient,
  userId: number
) => {
  const result = await client.query(
    `
      SELECT *
      FROM users
      WHERE id = $1
      FOR UPDATE
    `,
    [userId]
  )

  return result.rows[0] || null
}

export const getItemByIdForUpdate = async (
  client: PoolClient,
  itemId: number
) => {
  const result = await client.query(
    `
      SELECT *
      FROM items
      WHERE id = $1
      AND is_active = TRUE
      FOR UPDATE
    `,
    [itemId]
  )

  return result.rows[0] || null
}

export const reserveStock = async (
  client: PoolClient,
  itemId: number,
  quantity: number
) => {
  const result = await client.query(
    `
      UPDATE items
      SET
        stock = stock - $1,
        reserved_stock = reserved_stock + $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    [quantity, itemId]
  )

  return result.rows[0]
}

export const releaseReservedStock = async (
  client: PoolClient,
  itemId: number,
  quantity: number
) => {
  const result = await client.query(
    `
      UPDATE items
      SET
        stock = stock + $1,
        reserved_stock = reserved_stock - $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    [quantity, itemId]
  )

  return result.rows[0]
}

export const deductWalletBalance = async (
  client: PoolClient,
  userId: number,
  amount: number
) => {
  const result = await client.query(
    `
      UPDATE users
      SET
        wallet_balance = wallet_balance - $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    [amount, userId]
  )

  return result.rows[0]
}

export const refundWalletBalance = async (
  client: PoolClient,
  userId: number,
  amount: number
) => {
  const result = await client.query(
    `
      UPDATE users
      SET
        wallet_balance = wallet_balance + $1,
        updated_at = NOW()
      WHERE id = $2
      RETURNING *
    `,
    [amount, userId]
  )

  return result.rows[0]
}

export const createReservation = async (
  client: PoolClient,
  payload: {
    userId: number
    itemId: number
    quantity: number
    itemPrice: number
    totalAmount: number
    status: ReservationStatus
    idempotencyKey?: string
    failureReason?: string | null
    metadata?: Record<string, unknown> | null
  }
) => {
  const result = await client.query(
    `
      INSERT INTO reservations (
        user_id,
        item_id,
        quantity,
        item_price,
        total_amount,
        status,
        idempotency_key,
        failure_reason,
        metadata,
        created_at,
        updated_at
      )
      VALUES (
        $1,
        $2,
        $3,
        $4,
        $5,
        $6,
        $7,
        $8,
        $9,
        NOW(),
        NOW()
      )
      RETURNING *
    `,
    [
      payload.userId,
      payload.itemId,
      payload.quantity,
      payload.itemPrice,
      payload.totalAmount,
      payload.status,
      payload.idempotencyKey || null,
      payload.failureReason || null,
      payload.metadata ? JSON.stringify(payload.metadata) : null
    ]
  )

  return result.rows[0]
}

export const updateReservationStatus = async (
  client: PoolClient,
  reservationId: string,
  status: ReservationStatus,
  failureReason?: string
) => {
  const result = await client.query(
    `
      UPDATE reservations
      SET
        status = $1,
        failure_reason = $2,
        updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `,
    [status, failureReason || null, reservationId]
  )

  return result.rows[0]
}

export const getReservationById = async (
  client: PoolClient,
  reservationId: string
) => {
  const result = await client.query(
    `
      SELECT *
      FROM reservations
      WHERE id = $1
      LIMIT 1
    `,
    [reservationId]
  )

  return result.rows[0] || null
}
