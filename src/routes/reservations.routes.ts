import {
  reserveItemController,
  reserveItemSchema
} from '@/controllers/reservations/index.js'

import { Router } from 'express'
import { idempotencyMiddleware, validate } from '@/middleware/index.js'

const router = Router()

router.post(
  '/reserve-item',
  idempotencyMiddleware,
  validate(reserveItemSchema),
  reserveItemController
)

export default router
