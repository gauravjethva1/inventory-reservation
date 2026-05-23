import { Request, Response } from 'express'
import { reserveItemService } from './services/reservation.service.js'
import { STATUS_CODES } from '@/utils/constant/statusCode.js'
import { getValidatedData } from '@/utils/helpers/getValidatedData.js'
import { tryCatch } from '@/utils/helpers/tryCatch.js'

export const reserveItemController = tryCatch(
  async (req: Request, res: Response) => {
    const data = getValidatedData<{
      userId: number
      itemId: number
      quantity: number
    }>(req)

    await reserveItemService({
      ...data,
      idempotencyKey: req.idempotencyKey!
    })

    return res.status(STATUS_CODES.OK).json({
      success: true,
      message: 'Inventory reserved successfully',
      data: {
        user_id: 1,
        item_id: 1,
        quantity: 1
      }
    })
  }
)
