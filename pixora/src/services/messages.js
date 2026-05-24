import { supabase } from '../lib/supabase'

export const messageService = {
  async getConversation(userId, otherId) {
    const { data, error } = await supabase
      .from('messages')
      .select('*, sender:sender_id(id, name, avatar), receiver:receiver_id(id, name, avatar)')
      .or(`and(sender_id.eq.${userId},receiver_id.eq.${otherId}),and(sender_id.eq.${otherId},receiver_id.eq.${userId})`)
      .order('created_at', { ascending: true })
    if (error) throw error
    return data
  },

  async sendMessage({ sender_id, receiver_id, message, image_url = null }) {
    const { data, error } = await supabase
      .from('messages')
      .insert({ sender_id, receiver_id, message, image_url, is_read: false })
      .select('*, sender:sender_id(id, name, avatar)')
      .single()
    if (error) throw error
    return data
  },

  async markAsRead(senderId, receiverId) {
    await supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', senderId)
      .eq('receiver_id', receiverId)
      .eq('is_read', false)
  },

  async deleteMessage(id) {
    const { error } = await supabase.from('messages').delete().eq('id', id)
    if (error) throw error
  },

  async getContacts(userId) {
    // Get unique conversation partners
    const { data, error } = await supabase
      .from('messages')
      .select('sender_id, receiver_id, message, created_at, is_read')
      .or(`sender_id.eq.${userId},receiver_id.eq.${userId}`)
      .order('created_at', { ascending: false })
    if (error) return []

    const contactIds = new Set()
    const latestMessages = new Map()

    data.forEach(msg => {
      const otherId = msg.sender_id === userId ? msg.receiver_id : msg.sender_id
      if (!contactIds.has(otherId)) {
        contactIds.add(otherId)
        latestMessages.set(otherId, msg)
      }
    })

    if (contactIds.size === 0) return []

    const { data: users } = await supabase
      .from('users')
      .select('*')
      .in('id', [...contactIds])

    return users?.map(user => ({
      ...user,
      lastMessage: latestMessages.get(user.id),
    })) || []
  },

  async getUnreadCount(userId) {
    const { count } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .eq('receiver_id', userId)
      .eq('is_read', false)
    return count || 0
  },

  subscribeToMessages(userId, callback) {
    return supabase
      .channel(`messages:${userId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `receiver_id=eq.${userId}`,
      }, callback)
      .subscribe()
  },
}
