const jwt    = require('jsonwebtoken')
const prisma = require('../config/database').client
const logger = require('../utils/logger')

function initSocket(io) {
  // Auth middleware for every socket connection
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token
    if (!token) return next(new Error('Authentication required'))
    try {
      const payload     = jwt.verify(token, process.env.JWT_SECRET)
      socket.userId     = payload.sub
      socket.familyId   = payload.familyId
      next()
    } catch {
      next(new Error('Invalid token'))
    }
  })

  io.on('connection', async (socket) => {
    const { userId, familyId } = socket
    logger.info(`[Socket] Connected: user=${userId}`)

    // Join family-wide and personal rooms
    socket.join(`family:${familyId}`)
    socket.join(`user:${userId}`)

    // Mark online
    try {
      await prisma.user.update({ where: { id: userId }, data: { isOnline: true, lastSeen: new Date() } })
      io.to(`family:${familyId}`).emit('presence:online', { userId })
    } catch {}

    // ── Chat ──────────────────────────────────────────────
    socket.on('chat:joinRoom', async ({ roomId }) => {
      try {
        const member = await prisma.chatRoomMember.findFirst({ where: { roomId, userId } })
        if (!member) return socket.emit('error', { message: 'Not a member of this room' })
        socket.join(`room:${roomId}`)
        socket.emit('chat:joined', { roomId })
      } catch (e) {
        logger.error('[Socket] chat:joinRoom error:', e.message)
      }
    })

    socket.on('chat:sendMessage', async ({ roomId, text, replyToId }) => {
      try {
        const member = await prisma.chatRoomMember.findFirst({ where: { roomId, userId } })
        if (!member) return socket.emit('error', { message: 'Not a member of this room' })
        const message = await prisma.message.create({
          data: { roomId, familyId, senderId: userId, text, replyToId: replyToId || null, readBy: [userId] },
          include: {
            sender:  { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            replyTo: { select: { id: true, text: true, senderId: true } },
          },
        })
        io.to(`room:${roomId}`).emit('chat:newMessage', message)
      } catch (e) {
        logger.error('[Socket] chat:sendMessage error:', e.message)
        socket.emit('error', { message: 'Failed to send message' })
      }
    })

    socket.on('chat:typing', ({ roomId, isTyping }) => {
      socket.to(`room:${roomId}`).emit('chat:typing', { userId, isTyping })
    })

    socket.on('chat:react', async ({ messageId, emoji }) => {
      try {
        const existing = await prisma.messageReaction.findUnique({
          where: { messageId_userId_emoji: { messageId, userId, emoji } },
        })
        if (existing) {
          await prisma.messageReaction.delete({ where: { id: existing.id } })
        } else {
          await prisma.messageReaction.create({ data: { messageId, userId, emoji } })
        }
        const reactions = await prisma.messageReaction.findMany({ where: { messageId } })
        const msg = await prisma.message.findUnique({ where: { id: messageId } })
        if (msg) io.to(`room:${msg.roomId}`).emit('chat:reactionUpdated', { messageId, reactions })
      } catch (e) {
        logger.error('[Socket] chat:react error:', e.message)
      }
    })

    socket.on('chat:markRead', async ({ messageId }) => {
      try {
        const msg = await prisma.message.findUnique({ where: { id: messageId } })
        if (!msg) return
        if (!msg.readBy.includes(userId)) {
          await prisma.message.update({ where: { id: messageId }, data: { readBy: { push: userId } } })
        }
        io.to(`room:${msg.roomId}`).emit('chat:messageRead', { messageId, userId })
      } catch {}
    })

    // ── Tasks ──────────────────────────────────────────────
    socket.on('task:statusUpdate', ({ taskId, status }) => {
      io.to(`family:${familyId}`).emit('task:statusChanged', { taskId, status, updatedBy: userId })
    })

    // ── Dashboard ping ─────────────────────────────────────
    socket.on('dashboard:ping', () => {
      socket.emit('dashboard:pong', { serverTime: new Date().toISOString() })
    })

    // ── Disconnect ─────────────────────────────────────────
    socket.on('disconnect', async () => {
      logger.info(`[Socket] Disconnected: user=${userId}`)
      try {
        await prisma.user.update({ where: { id: userId }, data: { isOnline: false, lastSeen: new Date() } })
        io.to(`family:${familyId}`).emit('presence:offline', { userId, lastSeen: new Date() })
      } catch {}
    })
  })

  logger.info('[Socket] Handlers initialized')
}

module.exports = { initSocket }
