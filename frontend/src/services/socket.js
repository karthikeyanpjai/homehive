import { io } from 'socket.io-client'
import { useAuthStore } from '@/context/authStore'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:4000'

let socket = null

export function connectSocket() {
  const { accessToken } = useAuthStore.getState()
  if (!accessToken) return null

  socket = io(SOCKET_URL, {
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  })

  socket.on('connect', () => {
    console.log('🔌 Socket connected:', socket.id)
  })
  socket.on('disconnect', (reason) => {
    console.log('🔌 Socket disconnected:', reason)
  })
  socket.on('connect_error', (err) => {
    console.error('🔌 Socket error:', err.message)
  })

  return socket
}

export function getSocket() {
  return socket
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}

// Chat helpers
export const socketChat = {
  joinRoom:    (roomId)            => socket?.emit('chat:joinRoom', { roomId }),
  sendMessage: (roomId, text, replyToId) => socket?.emit('chat:sendMessage', { roomId, text, replyToId }),
  typing:      (roomId, isTyping)  => socket?.emit('chat:typing', { roomId, isTyping }),
  react:       (messageId, emoji)  => socket?.emit('chat:react', { messageId, emoji }),
  markRead:    (messageId)         => socket?.emit('chat:markRead', { messageId }),
}

// Task helpers
export const socketTasks = {
  updateStatus: (taskId, status) => socket?.emit('task:statusUpdate', { taskId, status }),
}
