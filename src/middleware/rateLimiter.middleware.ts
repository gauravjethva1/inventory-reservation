import rateLimit from 'express-rate-limit'

const isProduction = process.env.NODE_ENV === 'production'

export const limiter = rateLimit({
  windowMs: 1 * 60 * 1000,

  max: isProduction ? 300 : 100000,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    success: false,
    message: 'Too many requests, please try again later.'
  }
})
