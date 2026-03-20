const rateLimit = require('express-rate-limit')
module.exports = rateLimit({
  windowMs: 15 * 60 * 1000, max: 300,
  standardHeaders: true, legacyHeaders: false,
  message: { error: 'Too many requests — please try again later' },
  skip: (req) => req.path === '/health',
})
