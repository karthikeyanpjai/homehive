// ── middleware/auth.middleware.js ─────────────────────────
const jwt    = require('jsonwebtoken')
const prisma = require('../config/database').client

async function authenticate(req, res, next) {
  const header = req.headers.authorization
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No auth token provided' })
  }
  try {
    const token   = header.slice(7)
    const payload = jwt.verify(token, process.env.JWT_SECRET)
    const user    = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) return res.status(401).json({ error: 'User not found' })
    req.user = user
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}

function requireFamily(req, res, next) {
  if (!req.user?.familyId) return res.status(403).json({ error: 'No family membership' })
  next()
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({ error: `Requires role: ${roles.join(' or ')}` })
    }
    next()
  }
}

module.exports = { authenticate, requireFamily, requireRole }
