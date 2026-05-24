import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Send, Search, Smile, Image, Trash2, Check, CheckCheck, ArrowLeft, MoreVertical } from 'lucide-react'
import EmojiPicker from 'emoji-picker-react'
import { useAuth } from '../context/AuthContext'
import { messageService } from '../services/messages'
import { userService } from '../services/users'
import { supabase } from '../lib/supabase'
import { formatDistanceToNow, format, isToday, isYesterday } from 'date-fns'
import { uploadToCloudinary } from '../services/cloudinary'
import toast from 'react-hot-toast'

const formatMsgTime = (ts) => {
  const d = new Date(ts)
  if (isToday(d)) return format(d, 'HH:mm')
  if (isYesterday(d)) return `Yesterday ${format(d, 'HH:mm')}`
  return format(d, 'dd/MM/yyyy HH:mm')
}

const OnlineDot = ({ online }) => (
  <span className={`w-2.5 h-2.5 rounded-full border-2 border-dark-800 ${online ? 'bg-neon-green animate-pulse' : 'bg-dark-500'}`} />
)

export default function MessagesPage() {
  const { userId: paramUserId } = useParams()
  const { user, profile } = useAuth()
  const navigate = useNavigate()

  const [contacts, setContacts] = useState([])
  const [activeContact, setActiveContact] = useState(null)
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const [showEmoji, setShowEmoji] = useState(false)
  const [typing, setTyping] = useState(false)
  const [partnerTyping, setPartnerTyping] = useState(false)
  const [searchUser, setSearchUser] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [uploading, setUploading] = useState(false)
  const [loadingMsgs, setLoadingMsgs] = useState(false)
  const [unread, setUnread] = useState({})

  const bottomRef = useRef(null)
  const typingTimeout = useRef(null)
  const channelRef = useRef(null)

  // Load contacts
  const loadContacts = useCallback(async () => {
    if (!user) return
    const list = await messageService.getContacts(user.id)
    setContacts(list)
  }, [user])

  useEffect(() => { loadContacts() }, [loadContacts])

  // Set active from URL
  useEffect(() => {
    if (paramUserId && user) {
      userService.getProfile(paramUserId).then(p => {
        setActiveContact(p)
        loadMessages(p.id)
      }).catch(() => navigate('/messages'))
    }
  }, [paramUserId, user])

  const loadMessages = useCallback(async (contactId) => {
    if (!user) return
    setLoadingMsgs(true)
    const msgs = await messageService.getConversation(user.id, contactId)
    setMessages(msgs)
    setLoadingMsgs(false)
    messageService.markAsRead(contactId, user.id)
  }, [user])

  const selectContact = (contact) => {
    setActiveContact(contact)
    navigate(`/messages/${contact.id}`, { replace: true })
    loadMessages(contact.id)
    setSearchResults([])
    setSearchUser('')
  }

  // Realtime subscription
  useEffect(() => {
    if (!user || !activeContact) return

    const channel = supabase
      .channel(`chat:${[user.id, activeContact.id].sort().join('-')}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
        filter: `receiver_id=eq.${user.id}`,
      }, (payload) => {
        if (payload.new.sender_id === activeContact.id) {
          setMessages(prev => [...prev, payload.new])
          messageService.markAsRead(activeContact.id, user.id)
        }
      })
      .on('postgres_changes', {
        event: 'DELETE', schema: 'public', table: 'messages',
      }, (payload) => {
        setMessages(prev => prev.filter(m => m.id !== payload.old.id))
      })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        if (payload.userId === activeContact.id) {
          setPartnerTyping(payload.isTyping)
        }
      })
      .subscribe()

    channelRef.current = channel
    return () => { channel.unsubscribe(); channelRef.current = null }
  }, [user, activeContact])

  // Scroll to bottom
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, partnerTyping])

  const handleTyping = (val) => {
    setText(val)
    if (!channelRef.current) return
    channelRef.current.send({ type: 'broadcast', event: 'typing', payload: { userId: user.id, isTyping: val.length > 0 } })
    clearTimeout(typingTimeout.current)
    typingTimeout.current = setTimeout(() => {
      channelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId: user.id, isTyping: false } })
    }, 2000)
  }

  const sendMessage = async (content = text, imageUrl = null) => {
    if (!content.trim() && !imageUrl) return
    if (!activeContact) return
    setText('')

    const optimistic = {
      id: `tmp-${Date.now()}`,
      sender_id: user.id,
      receiver_id: activeContact.id,
      message: content,
      image_url: imageUrl,
      is_read: false,
      created_at: new Date().toISOString(),
      sender: { id: user.id, name: profile?.name, avatar: profile?.avatar },
    }
    setMessages(prev => [...prev, optimistic])

    try {
      const sent = await messageService.sendMessage({
        sender_id: user.id,
        receiver_id: activeContact.id,
        message: content,
        image_url: imageUrl,
      })
      setMessages(prev => prev.map(m => m.id === optimistic.id ? { ...sent, sender: optimistic.sender } : m))
      loadContacts()
    } catch {
      setMessages(prev => prev.filter(m => m.id !== optimistic.id))
      toast.error('Failed to send')
    }
  }

  const handleImageSend = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    setUploading(true)
    try {
      const { secure_url } = await uploadToCloudinary(f, () => {})
      await sendMessage('', secure_url)
    } catch {
      toast.error('Image send failed')
    }
    setUploading(false)
  }

  const handleDelete = async (msgId) => {
    await messageService.deleteMessage(msgId)
    setMessages(prev => prev.filter(m => m.id !== msgId))
  }

  const handleSearch = async (q) => {
    setSearchUser(q)
    if (q.length < 2) { setSearchResults([]); return }
    const results = await userService.searchUsers(q, user.id)
    setSearchResults(results)
  }

  const noChatSelected = !activeContact

  return (
    <div className="flex h-[calc(100vh-60px)] md:h-screen">
      {/* Contacts sidebar */}
      <div className={`w-full md:w-72 flex-shrink-0 flex flex-col glass border-r border-white/5 ${activeContact ? 'hidden md:flex' : 'flex'}`}>
        <div className="p-4 border-b border-white/5">
          <h2 className="font-display font-bold text-white text-lg mb-3">Messages</h2>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-dark-400" />
            <input
              value={searchUser}
              onChange={e => handleSearch(e.target.value)}
              placeholder="Search users..."
              className="input-field pl-9 text-sm py-2"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Search results */}
          {searchResults.length > 0 && (
            <div className="border-b border-white/5 p-2">
              <p className="text-xs text-dark-500 px-2 mb-1">Search results</p>
              {searchResults.map(u => (
                <button key={u.id} onClick={() => selectContact(u)}
                  className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-dark-600/50 transition-colors"
                >
                  <div className="relative">
                    <img src={u.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.id}`} className="w-9 h-9 rounded-full" alt="" />
                    <div className="absolute -bottom-0.5 -right-0.5"><OnlineDot online={u.status_online} /></div>
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-sm font-medium text-white truncate">{u.name}</p>
                    <p className="text-xs text-dark-400 truncate">{u.email}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {contacts.length === 0 && !searchResults.length ? (
            <div className="text-center py-12 px-4">
              <p className="text-dark-500 text-sm">No conversations yet</p>
              <p className="text-dark-600 text-xs mt-1">Search for users to start chatting</p>
            </div>
          ) : (
            contacts.map(contact => (
              <button
                key={contact.id}
                onClick={() => selectContact(contact)}
                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-dark-600/50 transition-colors ${activeContact?.id === contact.id ? 'bg-neon-blue/5 border-l-2 border-neon-blue' : ''}`}
              >
                <div className="relative flex-shrink-0">
                  <img src={contact.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${contact.id}`} className="w-10 h-10 rounded-full" alt="" />
                  <div className="absolute -bottom-0.5 -right-0.5"><OnlineDot online={contact.status_online} /></div>
                </div>
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-medium text-white truncate">{contact.name}</p>
                    {contact.lastMessage && (
                      <p className="text-xs text-dark-500 flex-shrink-0 ml-1">
                        {formatDistanceToNow(new Date(contact.lastMessage.created_at), { addSuffix: false })}
                      </p>
                    )}
                  </div>
                  {contact.lastMessage && (
                    <p className="text-xs text-dark-400 truncate">
                      {contact.lastMessage.sender_id === user?.id ? 'You: ' : ''}{contact.lastMessage.message || '📷 Image'}
                    </p>
                  )}
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat area */}
      <div className={`flex-1 flex flex-col ${noChatSelected ? 'hidden md:flex' : 'flex'}`}>
        {activeContact ? (
          <>
            {/* Chat header */}
            <div className="flex items-center gap-3 px-4 py-3 glass border-b border-white/5">
              <button onClick={() => { setActiveContact(null); navigate('/messages') }} className="md:hidden text-dark-400 hover:text-white">
                <ArrowLeft size={20} />
              </button>
              <div className="relative">
                <img src={activeContact.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activeContact.id}`} className="w-9 h-9 rounded-full" alt="" />
                <div className="absolute -bottom-0.5 -right-0.5"><OnlineDot online={activeContact.status_online} /></div>
              </div>
              <div className="flex-1">
                <p className="font-medium text-white text-sm">{activeContact.name}</p>
                <p className="text-xs text-dark-400">
                  {activeContact.status_online ? 'Online' : activeContact.last_seen
                    ? `Last seen ${formatDistanceToNow(new Date(activeContact.last_seen), { addSuffix: true })}`
                    : 'Offline'}
                </p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {loadingMsgs ? (
                <div className="flex items-center justify-center h-full">
                  <div className="w-8 h-8 rounded-full border-2 border-neon-blue border-t-transparent animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="w-16 h-16 rounded-2xl bg-dark-700/50 flex items-center justify-center mb-4">
                    <Send size={28} className="text-dark-500" />
                  </div>
                  <p className="text-dark-400 text-sm">No messages yet</p>
                  <p className="text-dark-600 text-xs mt-1">Say hi to {activeContact.name}!</p>
                </div>
              ) : (
                messages.map((msg, i) => {
                  const isMine = msg.sender_id === user.id
                  const showDate = i === 0 || format(new Date(messages[i-1].created_at), 'yyyy-MM-dd') !== format(new Date(msg.created_at), 'yyyy-MM-dd')

                  return (
                    <div key={msg.id}>
                      {showDate && (
                        <div className="text-center my-4">
                          <span className="text-xs text-dark-500 bg-dark-800/50 px-3 py-1 rounded-full">
                            {isToday(new Date(msg.created_at)) ? 'Today' : isYesterday(new Date(msg.created_at)) ? 'Yesterday' : format(new Date(msg.created_at), 'MMMM d, yyyy')}
                          </span>
                        </div>
                      )}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`flex items-end gap-2 group ${isMine ? 'flex-row-reverse' : ''}`}
                      >
                        {!isMine && (
                          <img src={activeContact.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${activeContact.id}`}
                            className="w-6 h-6 rounded-full flex-shrink-0 mb-1" alt="" />
                        )}
                        <div className={`max-w-[70%] ${isMine ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
                          {msg.image_url && (
                            <img src={msg.image_url} alt="shared" className={`rounded-xl max-w-xs cursor-pointer hover:opacity-90 transition-opacity ${isMine ? 'rounded-br-sm' : 'rounded-bl-sm'}`}
                              onClick={() => window.open(msg.image_url, '_blank')} />
                          )}
                          {msg.message && (
                            <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                              isMine
                                ? 'bg-gradient-to-br from-neon-blue to-neon-purple text-dark-900 rounded-br-sm'
                                : 'bg-dark-600/80 text-white rounded-bl-sm'
                            }`}>
                              {msg.message}
                            </div>
                          )}
                          <div className={`flex items-center gap-1.5 ${isMine ? 'flex-row-reverse' : ''}`}>
                            <span className="text-[10px] text-dark-500">{formatMsgTime(msg.created_at)}</span>
                            {isMine && (
                              msg.is_read
                                ? <CheckCheck size={12} className="text-neon-blue" />
                                : <Check size={12} className="text-dark-500" />
                            )}
                          </div>
                        </div>
                        {isMine && (
                          <button onClick={() => handleDelete(msg.id)}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-dark-500 hover:text-neon-pink p-1">
                            <Trash2 size={12} />
                          </button>
                        )}
                      </motion.div>
                    </div>
                  )
                })
              )}

              {/* Typing indicator */}
              <AnimatePresence>
                {partnerTyping && (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    className="flex items-center gap-2">
                    <img src={activeContact.avatar} className="w-6 h-6 rounded-full" alt="" />
                    <div className="bg-dark-600/80 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1">
                      {[0, 1, 2].map(i => (
                        <div key={i} className="w-1.5 h-1.5 bg-dark-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
              <div ref={bottomRef} />
            </div>

            {/* Emoji picker */}
            <AnimatePresence>
              {showEmoji && (
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="absolute bottom-20 right-4 z-20">
                  <EmojiPicker
                    theme="dark"
                    onEmojiClick={(e) => { setText(t => t + e.emoji); setShowEmoji(false) }}
                    height={350}
                    width={280}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Input */}
            <div className="relative flex items-center gap-2 p-4 glass border-t border-white/5">
              <label className="text-dark-400 hover:text-white cursor-pointer transition-colors flex-shrink-0">
                <Image size={20} />
                <input type="file" accept="image/*" className="hidden" onChange={handleImageSend} disabled={uploading} />
              </label>
              <button onClick={() => setShowEmoji(s => !s)} className="text-dark-400 hover:text-white transition-colors flex-shrink-0">
                <Smile size={20} />
              </button>
              <input
                value={text}
                onChange={e => handleTyping(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() } }}
                placeholder={`Message ${activeContact.name}...`}
                className="flex-1 bg-dark-700/50 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-dark-500 focus:outline-none focus:border-neon-blue/40 transition-colors"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!text.trim() || uploading}
                className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center text-dark-900 hover:opacity-90 transition-opacity disabled:opacity-30 disabled:cursor-not-allowed flex-shrink-0"
              >
                <Send size={16} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-neon-blue/20 to-neon-purple/20 border border-white/5 flex items-center justify-center mb-6">
              <Send size={36} className="text-neon-blue" />
            </div>
            <h3 className="font-display text-xl font-bold text-white mb-2">Your Messages</h3>
            <p className="text-dark-400 text-sm max-w-xs">Search for users or select a conversation to start chatting in real-time</p>
          </div>
        )}
      </div>
    </div>
  )
}
