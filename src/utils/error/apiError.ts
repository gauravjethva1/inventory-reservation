import { CustomError } from './customError.js'

class ApiError extends CustomError {
  readonly errorCode: string
  readonly statusCode: number

  constructor(
    message: string,
    statusCode: number,
    errorCode: string = 'API_ERROR'
  ) {
    super(message)
    this.errorCode = errorCode
    this.statusCode = statusCode

    Object.setPrototypeOf(this, ApiError.prototype)
  }

  serializeErrors() {
    return {
      code: this.errorCode,
      message: this.message
    }
  }
}

export { ApiError }
