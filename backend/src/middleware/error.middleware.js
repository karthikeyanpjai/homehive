// ── middleware/error.middleware.js ───────────────────────
const logger = require('../utils/logger')

function errorHandler(err, req, res, next) {
  logger.error(`${req.method} ${req.originalUrl} — ${err.message}`, { stack: err.stack })

  if (err.code === 'P2002') return res.status(409).json({ error: 'A record with that value already exists' })
  if (err.code === 'P2025') return res.status(404).json({ error: 'Record not found' })
  if (err.code === 'P2003') return res.status(400).json({ error: 'Foreign key constraint failed' })

  const status  = err.status || err.statusCode || 500
  const message = process.env.NODE_ENV === 'production' && status === 500
    ? 'Internal server error'
    : err.message

  res.status(status).json({ error: message })
}

module.exports = errorHandler


// ── middleware/validate.middleware.js ────────────────────
const { validationResult } = require('express-validator')

function validate(req, res, next) {
  const errors = validationResult(req)
  if (!errors.isEmpty()) {
    return res.status(422).json({ errors: errors.array() })
  }
  next()
}

module.exports = validate


// ── middleware/rateLimit.middleware.js ───────────────────
const rateLimit = require('express-rate-limit')

module.exports = rateLimit({
  windowMs:        15 * 60 * 1000,
  max:             300,
  standardHeaders: true,
  legacyHeaders:   false,
  message:         { error: 'Too many requests — please try again in 15 minutes' },
  skip:            (req) => req.path === '/health',
})
