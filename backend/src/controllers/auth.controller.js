const bcrypt = require('bcryptjs')
const jwt    = require('jsonwebtoken')
const { v4: uuid } = require('uuid')
const prisma = require('../config/database').client
const { redis } = require('../config/redis')
const EmailService = require('../services/email.service')
const logger = require('../utils/logger')

const ACCESS_TTL      = '15m'
const REFRESH_TTL     = '30d'
const REFRESH_TTL_MS  = 30 * 24 * 60 * 60 * 1000

const signAccess  = (p) => jwt.sign(p, process.env.JWT_SECRET,         { expiresIn: ACCESS_TTL  })
const signRefresh = (p) => jwt.sign(p, process.env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_TTL })

const sanitize = ({ passwordHash, ...user }) => user

// POST /api/v1/auth/register
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, memberType, familyName, timezone } = req.body
    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    // Check family name uniqueness
    const resolvedName = familyName?.trim() || `${lastName} Family`
    const existing = await prisma.family.findFirst({ where: { name: { equals: resolvedName, mode: 'insensitive' } } })
    if (existing) {
      return res.status(409).json({ error: `A family named "${resolvedName}" already exists. Choose a different name or use "Join a family" to join it.` })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const inviteCode   = `HIVE-${uuid().slice(0, 8).toUpperCase()}`

    const family = await prisma.family.create({
      data: {
        name:     resolvedName,
        inviteCode,
        timezone: timezone || 'America/Los_Angeles',
        members: {
          create: { firstName, lastName, email, passwordHash, memberType, role: 'ADMIN' },
        },
      },
      include: { members: true },
    })

    const user         = family.members[0]
    const accessToken  = signAccess({ sub: user.id, familyId: family.id, role: user.role })
    const refreshToken = signRefresh({ sub: user.id })

    await prisma.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    })

    try { await EmailService.sendWelcome(user, family) } catch {}

    res.status(201).json({
      accessToken,
      refreshToken,
      user: sanitize(user),
      family: { id: family.id, name: family.name, inviteCode: family.inviteCode },
    })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body
    const user = await prisma.user.findUnique({ where: { email }, include: { family: true } })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    await prisma.user.update({ where: { id: user.id }, data: { isOnline: true, lastSeen: new Date() } })

    const accessToken  = signAccess({ sub: user.id, familyId: user.familyId, role: user.role })
    const refreshToken = signRefresh({ sub: user.id })
    await prisma.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    })

    res.json({
      accessToken,
      refreshToken,
      user: sanitize(user),
      family: { id: user.family.id, name: user.family.name, inviteCode: user.family.inviteCode },
    })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/refresh-token
exports.refreshToken = async (req, res, next) => {
  try {
    const { refreshToken } = req.body
    let payload
    try { payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET) }
    catch { return res.status(401).json({ error: 'Invalid refresh token' }) }

    const stored = await prisma.refreshToken.findUnique({ where: { token: refreshToken } })
    if (!stored || stored.expiresAt < new Date()) {
      return res.status(401).json({ error: 'Refresh token expired' })
    }

    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user) return res.status(401).json({ error: 'User not found' })

    await prisma.refreshToken.delete({ where: { token: refreshToken } })

    const newAccess  = signAccess({ sub: user.id, familyId: user.familyId, role: user.role })
    const newRefresh = signRefresh({ sub: user.id })
    await prisma.refreshToken.create({
      data: { userId: user.id, token: newRefresh, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    })

    res.json({ accessToken: newAccess, refreshToken: newRefresh })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/join/:inviteCode
exports.joinFamily = async (req, res, next) => {
  try {
    const { inviteCode }                                                     = req.params
    const { firstName, lastName, email, password, memberType } = req.body

    const family = await prisma.family.findUnique({ where: { inviteCode } })
    if (!family) return res.status(404).json({ error: 'Invalid invite code' })
    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user         = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash, memberType, familyId: family.id, role: 'MEMBER' },
    })

    const accessToken  = signAccess({ sub: user.id, familyId: family.id, role: user.role })
    const refreshToken = signRefresh({ sub: user.id })
    await prisma.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    })

    res.status(201).json({ accessToken, refreshToken, user: sanitize(user), family: { id: family.id, name: family.name } })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/join-by-name
exports.joinByFamilyName = async (req, res, next) => {
  try {
    const { familyName, firstName, lastName, email, password, memberType } = req.body

    // Look up family by name (case-insensitive)
    const family = await prisma.family.findFirst({
      where: { name: { equals: familyName?.trim(), mode: 'insensitive' } },
    })
    if (!family) {
      return res.status(404).json({ error: `No family named "${familyName}" was found. Check the spelling or ask your family admin for the exact name.` })
    }

    if (await prisma.user.findUnique({ where: { email } })) {
      return res.status(409).json({ error: 'Email already registered' })
    }

    const passwordHash = await bcrypt.hash(password, 12)
    const user = await prisma.user.create({
      data: { firstName, lastName, email, passwordHash, memberType, familyId: family.id, role: 'MEMBER' },
    })

    const accessToken  = signAccess({ sub: user.id, familyId: family.id, role: user.role })
    const refreshToken = signRefresh({ sub: user.id })
    await prisma.refreshToken.create({
      data: { userId: user.id, token: refreshToken, expiresAt: new Date(Date.now() + REFRESH_TTL_MS) },
    })

    res.status(201).json({
      accessToken,
      refreshToken,
      user: sanitize(user),
      family: { id: family.id, name: family.name, inviteCode: family.inviteCode },
    })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body
    const user      = await prisma.user.findUnique({ where: { email } })
    if (user) {
      const token = uuid()
      await redis.setex(`pwd_reset:${token}`, 3600, user.id)
      try { await EmailService.sendPasswordReset(user, token) } catch {}
    }
    res.json({ message: 'If that email exists, a reset link was sent.' })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/reset-password
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body
    const userId = await redis.get(`pwd_reset:${token}`)
    if (!userId) return res.status(400).json({ error: 'Invalid or expired reset token' })

    const passwordHash = await bcrypt.hash(newPassword, 12)
    await prisma.user.update({ where: { id: userId }, data: { passwordHash } })
    await redis.del(`pwd_reset:${token}`)
    await prisma.refreshToken.deleteMany({ where: { userId } })

    res.json({ message: 'Password updated successfully.' })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/logout
exports.logout = async (req, res, next) => {
  try {
    const { refreshToken } = req.body
    if (refreshToken) {
      await prisma.refreshToken.deleteMany({ where: { token: refreshToken } })
    }
    await prisma.user.update({ where: { id: req.user.id }, data: { isOnline: false } })
    res.json({ message: 'Logged out.' })
  } catch (err) { next(err) }
}

// GET /api/v1/auth/me
exports.me = async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      include: {
        family: {
          include: {
            members: {
              select: { id: true, firstName: true, lastName: true, avatarUrl: true, memberType: true, role: true, isOnline: true, lastSeen: true },
            },
          },
        },
      },
    })
    res.json({ user: sanitize(user), family: user.family })
  } catch (err) { next(err) }
}

// PATCH /api/v1/auth/me
exports.updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, avatarUrl } = req.body
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { firstName, lastName, avatarUrl },
    })
    res.json({ user: sanitize(user) })
  } catch (err) { next(err) }
}

// POST /api/v1/auth/me/fcm-token
exports.updateFcmToken = async (req, res, next) => {
  try {
    await prisma.user.update({ where: { id: req.user.id }, data: { fcmToken: req.body.fcmToken } })
    res.json({ message: 'FCM token updated' })
  } catch (err) { next(err) }
}
