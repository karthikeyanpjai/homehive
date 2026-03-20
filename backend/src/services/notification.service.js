const prisma  = require('../config/database').client
const logger  = require('../utils/logger')

let firebaseApp = null
function getFirebase() {
  if (!firebaseApp && process.env.FIREBASE_PROJECT_ID) {
    try {
      const admin = require('firebase-admin')
      firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId:   process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey:  process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      })
      return admin
    } catch (e) {
      logger.warn('[Notif] Firebase init failed:', e.message)
    }
  }
  return null
}

// ── Send push via FCM ──────────────────────────────────────
async function sendPush(token, title, body, data = {}) {
  const fb = getFirebase()
  if (!fb || !token) return false
  try {
    await fb.messaging().send({
      token,
      notification: { title, body },
      data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)])),
      android: { priority: 'high', notification: { sound: 'default', channelId: 'homehive' } },
      apns:    { payload: { aps: { sound: 'default', badge: 1 } } },
    })
    return true
  } catch (e) {
    logger.warn(`[Notif] FCM push failed: ${e.message}`)
    return false
  }
}

// ── Store in-app notification ──────────────────────────────
async function storeNotification(userId, familyId, { type, title, body, channel = 'IN_APP', data = {} }) {
  try {
    return await prisma.notification.create({
      data: { userId, familyId, type, title, body, channel, data },
    })
  } catch (e) {
    logger.warn('[Notif] Store failed:', e.message)
  }
}

// ── Notify single user ─────────────────────────────────────
async function notifyUser(userId, { type, title, body, data = {} }) {
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } })
    if (!user) return

    // Always store in-app
    await storeNotification(userId, user.familyId, { type, title, body, channel: 'IN_APP', data })

    // Push
    const rule = await getRule(user.familyId, type)
    if ((rule?.channels || ['PUSH']).includes('PUSH') && user.fcmToken) {
      await sendPush(user.fcmToken, title, body, data)
    }

    // Email (dynamic import to avoid circular deps)
    if ((rule?.channels || []).includes('EMAIL')) {
      try {
        const EmailSvc = require('./email.service')
        await EmailSvc.sendNotification(user.email, user.firstName, title, body)
      } catch {}
    }
  } catch (e) {
    logger.error(`[Notif] notifyUser error for ${userId}:`, e.message)
  }
}

// ── Notify whole family ────────────────────────────────────
async function notifyFamily(familyId, { type, title, body, data = {}, excludeUserId }) {
  const members = await prisma.user.findMany({
    where: { familyId, ...(excludeUserId && { id: { not: excludeUserId } }) },
  })
  await Promise.all(members.map(m => notifyUser(m.id, { type, title, body, data })))
}

// ── Get rule with defaults ─────────────────────────────────
const DEFAULTS = {
  event:    ['PUSH','EMAIL','IN_APP'],
  task:     ['PUSH','IN_APP'],
  grocery:  ['PUSH','IN_APP'],
  budget:   ['PUSH','EMAIL','SMS','IN_APP'],
  birthday: ['PUSH','EMAIL','IN_APP'],
  chat:     ['PUSH','IN_APP'],
  vacation: ['PUSH','IN_APP'],
  photo:    ['IN_APP'],
}
async function getRule(familyId, type) {
  try {
    const rule = await prisma.notificationRule.findUnique({
      where: { familyId_type: { familyId, type } },
    })
    return rule || { channels: DEFAULTS[type] || ['IN_APP'] }
  } catch {
    return { channels: DEFAULTS[type] || ['IN_APP'] }
  }
}

// ── Reminder helpers ───────────────────────────────────────
async function sendEventReminder(event, daysAway) {
  const title = daysAway === 0 ? `Today: ${event.title}!` : `${event.title} — ${daysAway} day${daysAway !== 1 ? 's' : ''} away`
  const d     = new Date(event.date)
  const body  = `${d.toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })} at ${event.time || 'TBD'}`
  await notifyFamily(event.familyId, { type: 'event', title, body, data: { eventId: event.id } })
}

async function sendTaskDueReminder(task) {
  await notifyUser(task.assigneeId, {
    type:  'task',
    title: 'Task due today',
    body:  `${task.title}${task.dueTime ? ' · ' + task.dueTime : ''}`,
    data:  { taskId: task.id },
  })
}

async function sendBillReminder(bill, daysUntilDue) {
  const label = daysUntilDue === 0 ? 'Due today' : daysUntilDue < 0 ? '⚠ OVERDUE' : `Due in ${daysUntilDue} days`
  await notifyFamily(bill.familyId, {
    type:  'budget',
    title: `${label}: ${bill.label}`,
    body:  `$${bill.amount} · ${bill.category}`,
    data:  { billId: bill.id },
  })
}

async function sendGroceryReminder(familyId) {
  await notifyFamily(familyId, {
    type:  'grocery',
    title: 'Weekly grocery list ready!',
    body:  'Check your HomeHive grocery page for this week\'s items.',
  })
}

module.exports = {
  notifyUser,
  notifyFamily,
  sendPush,
  sendEventReminder,
  sendTaskDueReminder,
  sendBillReminder,
  sendGroceryReminder,
}
