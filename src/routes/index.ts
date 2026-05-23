import { errorHandler, errorLogger } from '@/middleware/index.js'
import reservationsRoutes from '@/routes/reservations.routes.js'
import { NotFoundError } from '@/utils/error/index.js'
import { Router } from 'express'

const router = Router()

/**
 * =========================================
 * Health Check
 * =========================================
 */
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Server is healthy',
    timestamp: new Date().toISOString()
  })
})

router.get('/metrics', (_req, res) => {
  res.status(200).json({
    success: true,
    uptime: process.uptime(),
    memoryUsage: process.memoryUsage(),
    cpuUsage: process.cpuUsage()
  })
})

router.use('/reservations', reservationsRoutes)

// Handle 404 error
router.use('*', () => {
  throw new NotFoundError('URL Not Found')
})

router.use(errorLogger)

router.use(errorHandler)

export default router
