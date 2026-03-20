const express = require('express')
const prisma = require('../config/database').client
const { authenticate, requireFamily } = require('../middleware/auth.middleware')
const router = express.Router()
router.use(authenticate, requireFamily)

function getMonday() {
  const d = new Date()
  const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  d.setHours(0, 0, 0, 0)
  return d
}

function getMonthStart() {
  const d = new Date()
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

// GET all chores with this-week assignments
router.get('/', async (req, res, next) => {
  try {
    const chores = await prisma.chore.findMany({
      where: { familyId: req.user.familyId },
      include: {
        assignments: {
          where: { weekOf: { gte: getMonday() } },
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
      },
      orderBy: { createdAt: 'asc' },
    })
    res.json(chores)
  } catch (e) { next(e) }
})

// GET earnings-summary — family-wide totals + per-member breakdown for this month
router.get('/earnings-summary', async (req, res, next) => {
  try {
    const assignments = await prisma.choreAssignment.findMany({
      where: {
        chore: { familyId: req.user.familyId },
        status: 'DONE',
        completedAt: { gte: getMonthStart() },
      },
      include: {
        chore: { select: { points: true, earnAmount: true } },
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, memberType: true } },
      },
    })

    const map = {}
    let totalDollars = 0
    let totalPoints = 0

    for (const a of assignments) {
      const uid = a.userId
      if (!map[uid]) {
        map[uid] = { user: a.user, points: 0, dollars: 0, completed: 0 }
      }
      const pts = a.chore.points || 0
      const usd = a.chore.earnAmount || 0
      map[uid].points    += pts
      map[uid].dollars   += usd
      map[uid].completed += 1
      totalPoints  += pts
      totalDollars += usd
    }

    const perMember = Object.values(map).sort((a, b) => b.dollars - a.dollars || b.points - a.points)
    res.json({ totalDollars, totalPoints, perMember })
  } catch (e) { next(e) }
})

// GET leaderboard — accumulated pts/$ from completed assignments this month
router.get('/leaderboard', async (req, res, next) => {
  try {
    const assignments = await prisma.choreAssignment.findMany({
      where: {
        chore: { familyId: req.user.familyId },
        status: 'DONE',
        completedAt: { gte: getMonthStart() },
      },
      include: {
        chore: { select: { points: true, earnAmount: true } },
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, memberType: true } },
      },
    })

    // Aggregate by userId
    const map = {}
    for (const a of assignments) {
      const uid = a.userId
      if (!map[uid]) {
        map[uid] = {
          user: a.user,
          points: 0,
          dollars: 0,
          completed: 0,
        }
      }
      map[uid].points += a.chore.points || 0
      map[uid].dollars += a.chore.earnAmount || 0
      map[uid].completed += 1
    }

    const leaderboard = Object.values(map).sort((a, b) => b.points - a.points || b.dollars - a.dollars)
    res.json(leaderboard)
  } catch (e) { next(e) }
})

// POST create a new chore type
router.post('/', async (req, res, next) => {
  try {
    const { name, icon, recurrence, points, earnAmount } = req.body
    const chore = await prisma.chore.create({
      data: {
        name,
        icon: icon || '🧹',
        recurrence: recurrence || 'weekly',
        points: points !== undefined && points !== '' ? parseInt(points, 10) : 10,
        earnAmount: earnAmount !== undefined && earnAmount !== '' ? parseFloat(earnAmount) : 0,
        familyId: req.user.familyId,
      },
    })
    res.status(201).json(chore)
  } catch (e) { next(e) }
})

// PATCH update chore reward settings
router.patch('/:id', async (req, res, next) => {
  try {
    const { name, icon, recurrence, points, earnAmount } = req.body
    const data = {}
    if (name !== undefined) data.name = name
    if (icon !== undefined) data.icon = icon
    if (recurrence !== undefined) data.recurrence = recurrence
    if (points !== undefined && points !== '') data.points = parseInt(points, 10)
    if (earnAmount !== undefined && earnAmount !== '') data.earnAmount = parseFloat(earnAmount)

    const chore = await prisma.chore.updateMany({
      where: { id: req.params.id, familyId: req.user.familyId },
      data,
    })
    res.json(chore)
  } catch (e) { next(e) }
})

// DELETE a chore type
router.delete('/:id', async (req, res, next) => {
  try {
    await prisma.chore.deleteMany({ where: { id: req.params.id, familyId: req.user.familyId } })
    res.json({ deleted: true })
  } catch (e) { next(e) }
})

// POST bulk-assign chores to a family member for specific days this week
// Body: { userId, choreIds: string[], days: number[] }  (days 0=Mon…6=Sun)
router.post('/assignments', async (req, res, next) => {
  try {
    const { userId, choreIds, days } = req.body
    if (!userId || !Array.isArray(choreIds) || choreIds.length === 0 || !Array.isArray(days) || days.length === 0) {
      return res.status(400).json({ error: 'userId, choreIds[], and days[] are required' })
    }

    // Verify the user belongs to this family
    const targetUser = await prisma.user.findFirst({ where: { id: userId, familyId: req.user.familyId } })
    if (!targetUser) return res.status(403).json({ error: 'User not in family' })

    // Get Monday of current week
    function getMonday() {
      const d = new Date()
      const day = d.getDay()
      d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
      d.setHours(0, 0, 0, 0)
      return d
    }
    const monday = getMonday()

    const created = []
    for (const choreId of choreIds) {
      // Verify chore belongs to this family
      const chore = await prisma.chore.findFirst({ where: { id: choreId, familyId: req.user.familyId } })
      if (!chore) continue

      for (const dayOffset of days) {
        const weekOf = new Date(monday)
        weekOf.setDate(monday.getDate() + dayOffset)

        const assignment = await prisma.choreAssignment.upsert({
          where: { choreId_userId_weekOf: { choreId, userId, weekOf } },
          update: {},   // already exists → no-op
          create: { choreId, userId, weekOf, status: 'PENDING' },
          include: {
            user:  { select: { id: true, firstName: true, lastName: true } },
            chore: { select: { id: true, name: true, icon: true } },
          },
        })
        created.push(assignment)
      }
    }

    res.status(201).json({ count: created.length, assignments: created })
  } catch (e) { next(e) }
})

// DELETE an assignment (un-assign a chore from a member/day)
router.delete('/assignments/:id', async (req, res, next) => {
  try {
    // Only allow if chore belongs to this family
    const assignment = await prisma.choreAssignment.findFirst({
      where: { id: req.params.id },
      include: { chore: { select: { familyId: true } } },
    })
    if (!assignment || assignment.chore.familyId !== req.user.familyId) {
      return res.status(404).json({ error: 'Assignment not found' })
    }
    await prisma.choreAssignment.delete({ where: { id: req.params.id } })
    res.json({ deleted: true })
  } catch (e) { next(e) }
})

// PATCH mark an assignment done
router.patch('/assignments/:id/done', async (req, res, next) => {
  try {
    const a = await prisma.choreAssignment.update({
      where: { id: req.params.id },
      data: { status: 'DONE', completedAt: new Date() },
    })
    res.json(a)
  } catch (e) { next(e) }
})

module.exports = router
