import logger from '@/config/logger.js'
import expressWinston from 'express-winston'

export const requestLogger = expressWinston.logger({
  winstonInstance: logger,
  meta: true,
  msg: 'HTTP {{req.method}} {{req.url}}'
})
