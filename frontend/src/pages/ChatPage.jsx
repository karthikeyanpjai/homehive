import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Send, Plus, MessageCircle, Lock } from 'lucide-react'
import { useChatRooms, useMessages } from '@/hooks/useApi'
import { getSocket, socketChat } from '@/services/socket'
import { useAuthStore } from '@/context/authStore'
import {
  Card, Button, PageLoader, EmptyState, Avatar, Badge
} from '@/components/ui'
import { cn, formatRelative, initials, getMemberColorById } from '@/utils/helpers'

export default function ChatPage() {
  const { roomId: paramRoomId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const { data: rooms = [], isLoading } = useChatRooms()
  const [activeRoomId, setActiveRoomId] = useState(paramRoomId || null)
  const [localMessages, setLocalMessages] = useState([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [typingUser, setTypingUser] = useState(null)
  const messagesEndRef = useRef(null)
  const typingTimer = useRef(null)

  const { data: messageData } = useMessages(activeRoomId)

  useEffect(() => {
    if (messageData?.messages) {
      setLocalMessages(messageData.messages)
    }
  }, [messageData])

  useEffect(() => {
    if (!activeRoomId) return
    const socket = getSocket()
    if (!socket) return

    socketChat.joinRoom(activeRoomId)

    socket.on('chat:newMessage', (msg) => {
      setLocalMessages(prev => [...prev, msg])
    })
    socket.on('chat:typing', ({ userId: uid, isTyping }) => {
      if (uid !== user?.id) setTypingUser(isTyping ? uid : null)
    })
    socket.on('chat:reactionUpdated', ({ messageId, reactions }) => {
      setLocalMessages(prev => prev.map(m => m.id === messageId ? { ...m, reactions } : m))
    })

    return () => {
      socket.off('chat:newMessage')
      socket.off('chat:typing')
      socket.off('chat:reactionUpdated')
    }
  }, [activeRoomId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [localMessages])

  function selectRoom(id) {
    setActiveRoomId(id)
    setLocalMessages([])
    navigate(`/chat/${id}`)
  }

  function sendMessage() {
    if (!input.trim() || !activeRoomId) return
    socketChat.sendMessage(activeRoomId, input.trim())
    setInput('')
    setTyping(false)
  }

  function handleTyping(val) {
    setInput(val)
    if (!typing) {
      setTyping(true)
      socketChat.typing(activeRoomId, true)
    }
    clearTimeout(typingTimer.current)
    typingTimer.current = setTimeout(() => {
      setTyping(false)
      socketChat.typing(activeRoomId, false)
    }, 1500)
  }

  const activeRoom = rooms.find(r => r.id === activeRoomId)
  const commonRooms  = rooms.filter(r => r.type === 'COMMON')
  const privateRooms = rooms.filter(r => r.type === 'PRIVATE')

  if (isLoading) return <PageLoader />

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-0 rounded-2xl overflow-hidden border border-surface-200 bg-white shadow-card">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 border-r border-surface-100 flex flex-col bg-white">
        <div className="p-4 border-b border-surface-100">
          <h2 className="font-semibold text-surface-900 text-sm">Family chat</h2>
          <p className="text-xs text-surface-400 mt-0.5">{rooms.length} rooms</p>
        </div>

        <div className="flex-1 overflow-y-auto py-2 no-scrollbar">
          {commonRooms.length > 0 && (
            <div className="mb-2">
              <p className="text-2xs font-semibold text-surface-400 uppercase tracking-widest px-4 py-2">Group rooms</p>
              {commonRooms.map(room => (
                <RoomItem key={room.id} room={room} active={activeRoomId === room.id} onClick={() => selectRoom(room.id)} />
              ))}
            </div>
          )}
          {privateRooms.length > 0 && (
            <div>
              <p className="text-2xs font-semibold text-surface-400 uppercase tracking-widest px-4 py-2">Private</p>
              {privateRooms.map(room => (
                <RoomItem key={room.id} room={room} active={activeRoomId === room.id} onClick={() => selectRoom(room.id)} isPrivate />
              ))}
            </div>
          )}
        </div>

        <div className="p-3 border-t border-surface-100">
          <Button variant="secondary" size="sm" className="w-full">
            <Plus className="w-3.5 h-3.5" /> New room
          </Button>
        </div>
      </div>

      {/* Chat area */}
      {activeRoom ? (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat header */}
          <div className="flex items-center gap-3 px-5 py-3.5 border-b border-surface-100 bg-white">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold"
              style={{ background: activeRoom.iconBg, color: activeRoom.iconColor }}
            >
              {activeRoom.icon}
            </div>
            <div>
              <p className="font-semibold text-sm text-surface-900">{activeRoom.name}</p>
              <p className="text-xs text-surface-400">
                {activeRoom.type === 'COMMON' ? `${activeRoom.members?.length || 0} members` : 'Private chat'}
              </p>
            </div>
            {activeRoom.type === 'PRIVATE' && (
              <Badge variant="gray" className="ml-auto"><Lock className="w-3 h-3" /> Private</Badge>
            )}
          </div>

          {/* Pinned message */}
          {activeRoom.pinnedMsg && (
            <div className="px-5 py-2 bg-brand-50 border-b border-brand-100 text-xs text-brand-700 font-medium">
              📌 {activeRoom.pinnedMsg}
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
            {localMessages.length === 0 && (
              <div className="flex items-center justify-center h-full">
                <EmptyState icon={MessageCircle} title="No messages yet" description="Start the conversation!" />
              </div>
            )}
            {localMessages.map((msg, i) => {
              const isMe = msg.senderId === user?.id
              const sender = msg.sender
              const showAvatar = i === 0 || localMessages[i-1]?.senderId !== msg.senderId
              const { bg, text } = getMemberColorById(msg.senderId)

              return (
                <div key={msg.id} className={cn('flex gap-2.5 items-end', isMe && 'flex-row-reverse', !showAvatar && (isMe ? 'mr-10' : 'ml-10'))}>
                  {showAvatar && !isMe ? (
                    <div className={cn('avatar-sm flex-shrink-0', bg, text)}>
                      {sender ? initials(`${sender.firstName}`) : '?'}
                    </div>
                  ) : !isMe ? <div className="w-7 flex-shrink-0" /> : null}

                  <div className={cn('max-w-xs lg:max-w-md', isMe && 'items-end flex flex-col')}>
                    {showAvatar && !isMe && (
                      <p className="text-2xs text-surface-400 mb-1 ml-1">{sender?.firstName}</p>
                    )}
                    {msg.replyTo && (
                      <div className="text-2xs text-surface-400 border-l-2 border-surface-300 pl-2 mb-1 bg-surface-50 rounded py-0.5 px-1">
                        ↩ {msg.replyTo.text?.slice(0, 40)}...
                      </div>
                    )}
                    <div className={cn(
                      'px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed',
                      isMe
                        ? 'bg-brand-500 text-white rounded-br-sm'
                        : 'bg-surface-100 text-surface-900 rounded-bl-sm'
                    )}>
                      {msg.text}
                    </div>
                    <p className="text-2xs text-surface-400 mt-0.5 mx-1">{formatRelative(msg.createdAt)}</p>
                  </div>
                </div>
              )
            })}

            {typingUser && (
              <div className="flex gap-2.5 items-end">
                <div className="avatar-sm bg-surface-100 text-surface-400">{initials(typingUser.slice(0,4))}</div>
                <div className="bg-surface-100 rounded-2xl rounded-bl-sm px-4 py-3">
                  <div className="flex gap-1">
                    {[0,1,2].map(i => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-surface-400 animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t border-surface-100 bg-white">
            <div className="flex items-end gap-2">
              <div className="flex-1 bg-surface-50 border border-surface-200 rounded-xl px-4 py-2.5 focus-within:border-brand-400 focus-within:ring-2 focus-within:ring-brand-100 transition-all">
                <textarea
                  rows={1}
                  value={input}
                  onChange={e => handleTyping(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }}}
                  placeholder="Type a message…"
                  className="w-full bg-transparent text-sm text-surface-800 placeholder-surface-400 resize-none focus:outline-none"
                />
              </div>
              <Button
                variant="primary"
                size="md"
                className="w-10 h-10 rounded-xl p-0"
                onClick={sendMessage}
                disabled={!input.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center bg-surface-50">
          <EmptyState icon={MessageCircle} title="Select a chat room" description="Choose a room from the sidebar to start messaging." />
        </div>
      )}
    </div>
  )
}

function RoomItem({ room, active, onClick, isPrivate }) {
  const lastMsg = room.messages?.[0]
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2.5 px-4 py-2.5 transition-colors text-left',
        active ? 'bg-brand-50 text-brand-700' : 'hover:bg-surface-50'
      )}
    >
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0"
        style={{ background: room.iconBg, color: room.iconColor }}
      >
        {isPrivate ? <Lock className="w-3.5 h-3.5" /> : room.icon}
      </div>
      <div className="flex-1 min-w-0">
        <p className={cn('text-xs font-semibold truncate', active ? 'text-brand-700' : 'text-surface-800')}>{room.name}</p>
        {lastMsg && (
          <p className="text-2xs text-surface-400 truncate">{lastMsg.text}</p>
        )}
      </div>
      {room.unread > 0 && (
        <span className="w-4 h-4 rounded-full bg-red-500 text-white text-2xs font-bold flex items-center justify-center flex-shrink-0">
          {room.unread}
        </span>
      )}
    </button>
  )
}
