const cron   = require('node-cron')
const prisma = require('../config/database').client
const NotifSvc = require('./notification.service')
const DepositSvc = require('./deposit.service')
const logger = require('../utils/logger')

function startCrons() {
  // ── Daily 7am — task due reminders ───────────────────────
  cron.schedule('0 7 * * *', async () => {
    logger.info('[Cron] Task due reminders running')
    try {
      const today = new Date(); today.setHours(0,0,0,0)
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate()+1)
      const tasks = await prisma.task.findMany({
        where: { dueDate: { gte: today, lt: tomorrow }, status: { not: 'COMPLETED' } },
        include: { assignee: true },
      })
      for (const t of tasks) await NotifSvc.sendTaskDueReminder(t)
      logger.info(`[Cron] Sent ${tasks.length} task reminders`)
    } catch (e) { logger.error('[Cron] Task reminders error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  // ── Daily 8am — event reminders (7d, 1d, day-of) ─────────
  cron.schedule('0 8 * * *', async () => {
    logger.info('[Cron] Event reminders running')
    try {
      const today = new Date(); today.setHours(0,0,0,0)
      for (const days of [7, 1, 0]) {
        const target  = new Date(today); target.setDate(target.getDate()+days)
        const nextDay = new Date(target); nextDay.setDate(nextDay.getDate()+1)
        const events  = await prisma.event.findMany({ where: { date: { gte: target, lt: nextDay } } })
        for (const e of events) await NotifSvc.sendEventReminder(e, days)
      }
    } catch (e) { logger.error('[Cron] Event reminders error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  // ── Daily 9am — bill due/overdue alerts ───────────────────
  cron.schedule('0 9 * * *', async () => {
    logger.info('[Cron] Bill reminders running')
    try {
      const today = new Date()
      const todayDay = today.getDate()
      const month = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`
      const bills = await prisma.budgetEntry.findMany({
        where: { month, status: { not: 'PAID' }, recurring: true },
      })
      for (const bill of bills) {
        if (!bill.dueDay) continue
        const daysUntil = bill.dueDay - todayDay
        if ([3, 0, -1, -2].includes(daysUntil)) {
          if (daysUntil < 0) {
            await prisma.budgetEntry.update({ where: { id: bill.id }, data: { status: 'OVERDUE' } })
          }
          await NotifSvc.sendBillReminder(bill, daysUntil)
        }
      }
    } catch (e) { logger.error('[Cron] Bill reminders error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  // ── Sunday 8am — weekly grocery reminder ─────────────────
  cron.schedule('0 8 * * 0', async () => {
    logger.info('[Cron] Grocery reminders running')
    try {
      const families = await prisma.family.findMany({ select: { id: true } })
      for (const f of families) await NotifSvc.sendGroceryReminder(f.id)
    } catch (e) { logger.error('[Cron] Grocery reminder error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  // ── Monday 6am — rotate chore assignments ────────────────
  cron.schedule('0 6 * * 1', async () => {
    logger.info('[Cron] Rotating chore assignments')
    try {
      const weekOf = new Date(); weekOf.setHours(0,0,0,0)
      const families = await prisma.family.findMany({ include: { members: true, chores: true } })
      for (const family of families) {
        const members = family.members.filter(m => ['PARENT','CHILD','TEEN'].includes(m.memberType))
        const chores  = family.chores
        if (!members.length || !chores.length) continue
        for (let i = 0; i < chores.length; i++) {
          const assignee = members[i % members.length]
          await prisma.choreAssignment.upsert({
            where:  { choreId_userId_weekOf: { choreId: chores[i].id, userId: assignee.id, weekOf } },
            update: {},
            create: { choreId: chores[i].id, userId: assignee.id, weekOf },
          })
        }
      }
      logger.info('[Cron] Chore assignments rotated')
    } catch (e) { logger.error('[Cron] Chore rotation error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  // ── Sunday 9pm — auto-deposit kid task earnings ───────────
  cron.schedule('0 21 * * 0', async () => {
    logger.info('[Cron] Processing weekly kid earnings')
    try {
      const weekStart = new Date(); weekStart.setDate(weekStart.getDate()-6); weekStart.setHours(0,0,0,0)
      const weekEnd   = new Date(); weekEnd.setHours(23,59,59,999)
      const earnings  = await prisma.taskEarning.findMany({
        where:   { earnedAt: { gte: weekStart, lte: weekEnd } },
        include: { user: true },
      })
      const byUser = earnings.reduce((acc, e) => {
        if (!['CHILD','TEEN'].includes(e.user.memberType)) return acc
        if (!acc[e.userId]) acc[e.userId] = { user: e.user, total: 0 }
        acc[e.userId].total += e.amount
        return acc
      }, {})
      for (const { user, total } of Object.values(byUser)) {
        if (total > 0) {
          await DepositSvc.autoDepositKidEarnings(user.id, user.familyId, total)
          logger.info(`[Cron] Auto-deposited $${total.toFixed(2)} for ${user.firstName}`)
        }
      }
    } catch (e) { logger.error('[Cron] Kid deposits error:', e.message) }
  }, { timezone: 'America/Los_Angeles' })

  logger.info('[Cron] All 6 jobs scheduled')
}

module.exports = { startCrons }
