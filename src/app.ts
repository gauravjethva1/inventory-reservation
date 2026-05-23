import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import dotenv from 'dotenv-safe'
import router from '@/routes/index.js'
import compression from 'compression'
import {
  attachRequestIdMiddleware,
  limiter,
  requestLogger
} from '@/middleware/index.js'
import rateLimit from 'express-rate-limit'

dotenv.config()

const app = express()

app.use(helmet())

app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }))

app.use(compression())

app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ limit: '10mb', extended: true }))

app.use(attachRequestIdMiddleware)
app.use(requestLogger)

/**
 * =========================================
 * Rate Limiter
 * =========================================
 */
// app.use(limiter)

app.use(cookieParser())

app.use('/api/v1', router)

export default app
