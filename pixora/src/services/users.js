import { supabase } from '../lib/supabase'

export const userService = {
  async getProfile(userId) {
    const { data, error } = await supabase.from('users').select('*').eq('id', userId).single()
    if (error) throw error
    return data
  },

  async updateProfile(userId, updates) {
    const { data, error } = await supabase.from('users').update(updates).eq('id', userId).select().single()
    if (error) throw error
    return data
  },

  async searchUsers(query, currentUserId) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, email, avatar, status_online, last_seen')
      .neq('id', currentUserId)
      .or(`name.ilike.%${query}%,email.ilike.%${query}%`)
      .limit(10)
    if (error) throw error
    return data
  },

  async updateOnlineStatus(userId, online) {
    await supabase.from('users').update({
      status_online: online,
      last_seen: new Date().toISOString(),
    }).eq('id', userId)
  },

  subscribeToUser(userId, callback) {
    return supabase
      .channel(`user:${userId}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'users',
        filter: `id=eq.${userId}`,
      }, callback)
      .subscribe()
  },
}
