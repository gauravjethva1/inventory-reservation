import { ErrorRequestHandler } from 'express'
import { CustomError } from '@/utils/error/customError.js'
import { STATUS_CODES } from '@/utils/constant/statusCode.js'
import logger from '@/config/logger.js'

// @ts-expect-error returned function
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  logger.error(error)

  if (error instanceof CustomError) {
    return res.status(error.statusCode).json({
      success: false,
      ...error.serializeErrors()
    })
  }

  res.status(STATUS_CODES.INTERNAL_SERVER_ERROR).json({
    success: false,
    error: 'Something went wrong!!'
  })
}

export { errorHandler }
