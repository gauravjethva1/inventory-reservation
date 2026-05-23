import logger from '@/config/logger.js'
import expressWinston from 'express-winston'

export const errorLogger = expressWinston.errorLogger({
  winstonInstance: logger
})
