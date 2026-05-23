export interface IUser {
  id: number
  name: string
  wallet_balance: number
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface IItem {
  id: number
  name: string
  stock: number
  reserved_stock: number
  price: number
  is_active: boolean
  created_at: Date
  updated_at: Date
}

export interface IReservation {
  id: string
  user_id: number
  item_id: number
  quantity: number
  item_price: number
  total_amount: number
  status: ReservationStatus
  idempotency_key?: string
  failure_reason?: string
  metadata?: Record<string, any>
  created_at: Date
  updated_at: Date
}

export interface IIdempotencyKey {
  id: number
  idempotency_key: string
  request_hash: string
  response_payload?: Record<string, any>
  status: IdempotencyStatus
  created_at: Date
  updated_at: Date
}

export interface ITransactionLog {
  id: number
  request_id?: string
  user_id?: number
  item_id?: number
  operation: string
  status: string
  error_message?: string
  metadata?: Record<string, any>
  created_at: Date
}

export type IdempotencyStatus = 'PROCESSING' | 'COMPLETED' | 'FAILED'

export enum ReservationStatus {
  PENDING = 'PENDING',
  RESERVED = 'RESERVED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  EXPIRED = 'EXPIRED'
}
