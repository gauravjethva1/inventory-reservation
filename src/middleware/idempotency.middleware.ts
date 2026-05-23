import { STATUS_CODES } from '@/utils/constant/index.js'
import { Request, Response, NextFunction } from 'express'

export const idempotencyMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const idempotencyKey = req.headers['idempotency-key']

  if (!idempotencyKey) {
    console.warn('idempotency-key header is missing')
    res.status(STATUS_CODES.BAD_REQUEST).json({
      success: false,
      message: 'idempotency-key header is required'
    })
    return
  }

  req.idempotencyKey = String(idempotencyKey)

  next()
}
