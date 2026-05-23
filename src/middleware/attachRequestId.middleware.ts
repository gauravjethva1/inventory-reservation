import { NextFunction, Request, Response } from 'express'
import { v4 as uuid } from 'uuid'

export const attachRequestIdMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  req.requestId = uuid()

  res.setHeader('x-request-id', req.requestId)

  next()
}
