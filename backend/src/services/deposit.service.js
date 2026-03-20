const prisma = require('../config/database').client
const logger = require('../utils/logger')

const KID_ALLOC = {
  custodial: 0.50,
  college:   0.30,
  goal_jar:  0.10,
  cash_jar:  0.10,
}

function getWeekStart() {
  const d   = new Date()
  const day = d.getDay()
  d.setDate(d.getDate() - day + (day === 0 ? -6 : 1))
  d.setHours(0, 0, 0, 0)
  return d
}

// ── Auto-deposit kid earnings per allocation split ─────────
async function autoDepositKidEarnings(userId, familyId, totalAmount) {
  if (totalAmount <= 0) return
  const weekOf = getWeekStart()

  const deposits = Object.entries(KID_ALLOC).map(([dest, pct]) => ({
    userId,
    familyId,
    amount:      Math.round(totalAmount * pct * 100) / 100,
    destination: dest,
    source:      'task_earnings',
    weekOf,
  }))

  try {
    const created = await prisma.$transaction(
      deposits.map(d => prisma.deposit.create({ data: d }))
    )

    // Update custodial investment
    await prisma.investment.updateMany({
      where: { familyId, ownerId: userId, type: 'custodial' },
      data:  { currentValue: { increment: totalAmount * KID_ALLOC.custodial } },
    })

    // Update 529 college fund
    await prisma.investment.updateMany({
      where: { familyId, ownerId: userId, type: 'college_529' },
      data:  { currentValue: { increment: totalAmount * KID_ALLOC.college } },
    })

    logger.info(`[Deposit] Auto-deposited $${totalAmount.toFixed(2)} for user ${userId}`)
    return created
  } catch (e) {
    logger.error('[Deposit] autoDepositKidEarnings error:', e.message)
    throw e
  }
}

// ── Manual deposit ─────────────────────────────────────────
async function manualDeposit(userId, familyId, { amount, destination, source, notes }) {
  const weekOf  = getWeekStart()
  const deposit = await prisma.deposit.create({
    data: { userId, familyId, amount: parseFloat(amount), destination, source, notes, weekOf },
  })

  // Reflect in investment account if applicable
  const invTypeMap = {
    stocks:    'stocks',
    '401k':    '401k',
    ira:       'IRA',
    hysa:      'HYSA',
    custodial: 'custodial',
    college:   'college_529',
  }
  const invType = invTypeMap[destination]
  if (invType) {
    await prisma.investment.updateMany({
      where: { familyId, ownerId: userId, type: invType },
      data:  { currentValue: { increment: parseFloat(amount) } },
    }).catch(() => {})
  }

  return deposit
}

// ── Get member earnings summary ────────────────────────────
async function getMemberEarnings(userId, familyId, period = 'month') {
  const since = new Date()
  if (period === 'month')  since.setDate(1)
  else if (period === 'week') since.setDate(since.getDate() - 7)
  else since.setFullYear(since.getFullYear() - 1)

  const [taskEarnings, deposits] = await Promise.all([
    prisma.taskEarning.findMany({
      where:   { userId, earnedAt: { gte: since } },
      include: { task: { select: { title: true } } },
    }),
    prisma.deposit.findMany({
      where: { userId, familyId, weekOf: { gte: since } },
    }),
  ])

  const totalEarned    = taskEarnings.reduce((s, e) => s + e.amount, 0)
  const totalDeposited = deposits.reduce((s, d) => s + d.amount, 0)

  const byDestination = deposits.reduce((acc, d) => {
    acc[d.destination] = (acc[d.destination] || 0) + d.amount
    return acc
  }, {})

  return { totalEarned, totalDeposited, taskEarnings, deposits, byDestination }
}

module.exports = { autoDepositKidEarnings, manualDeposit, getMemberEarnings }
