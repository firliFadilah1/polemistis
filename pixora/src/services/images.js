import { supabase } from '../lib/supabase'

export const imageService = {
  async create(data) {
    const { data: img, error } = await supabase.from('images').insert(data).select().single()
    if (error) throw error
    return img
  },

  async getPublic({ limit = 20, offset = 0, search = '', tag = '' } = {}) {
    let query = supabase
      .from('images')
      .select('*, users(id, name, avatar)')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (search) query = query.ilike('title', `%${search}%`)
    if (tag) query = query.contains('tag', [tag])

    const { data, error } = await query
    if (error) throw error
    return data
  },

  async getUserImages(userId) {
    const { data, error } = await supabase
      .from('images')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
    if (error) throw error
    return data
  },

  async update(id, updates) {
    const { data, error } = await supabase.from('images').update(updates).eq('id', id).select().single()
    if (error) throw error
    return data
  },

  async delete(id) {
    const { error } = await supabase.from('images').delete().eq('id', id)
    if (error) throw error
  },

  async incrementDownload(id) {
    const { error } = await supabase.rpc('increment_download', { image_id: id })
    if (error) {
      // fallback
      const { data } = await supabase.from('images').select('download_count').eq('id', id).single()
      if (data) await supabase.from('images').update({ download_count: (data.download_count || 0) + 1 }).eq('id', id)
    }
  },

  async toggleLike(imageId, userId) {
    const { data: existing } = await supabase
      .from('likes')
      .select('id')
      .eq('image_id', imageId)
      .eq('user_id', userId)
      .single()

    if (existing) {
      await supabase.from('likes').delete().eq('id', existing.id)
      await supabase.from('images').update({ likes: supabase.rpc('decrement', { x: 1 }) }).eq('id', imageId)
      return false
    } else {
      await supabase.from('likes').insert({ image_id: imageId, user_id: userId })
      const { data } = await supabase.from('images').select('likes').eq('id', imageId).single()
      await supabase.from('images').update({ likes: (data?.likes || 0) + 1 }).eq('id', imageId)
      return true
    }
  },

  async getUserLikes(userId) {
    const { data, error } = await supabase.from('likes').select('image_id').eq('user_id', userId)
    if (error) return []
    return data.map(l => l.image_id)
  },
}
