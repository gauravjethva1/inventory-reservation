import { NextFunction, Request, Response } from 'express'
import { NotFoundError } from '../error/notFoundError.js'

type Controller = (
  req: Request,
  res: Response,
  next?: NextFunction
) => Promise<unknown>

type OnError = (
  error: unknown,
  req: Request,
  res: Response
) => Promise<void> | void

export const tryCatch = (controller: Controller, onError?: OnError) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await controller(req, res, next)
    } catch (error) {
      if (onError) {
        if (!(error instanceof NotFoundError)) {
          onError(error, req, res)
        }
      }

      next(error)
    }
  }
}
