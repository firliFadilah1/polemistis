import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Camera, Edit2, Save, X, Image, Heart, Download, MessageCircle } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { userService } from '../services/users'
import { imageService } from '../services/images'
import { uploadToCloudinary } from '../services/cloudinary'
import { getThumbnailUrl } from '../services/cloudinary'
import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export default function ProfilePage() {
  const { userId } = useParams()
  const { user, profile: myProfile, refreshProfile } = useAuth()

  const targetId = userId || user?.id
  const isOwn = targetId === user?.id

  const [profile, setProfile] = useState(null)
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!targetId) return
    const load = async () => {
      setLoading(true)
      const [p, imgs] = await Promise.all([
        userService.getProfile(targetId),
        imageService.getUserImages(targetId),
      ])
      setProfile(p)
      setEditName(p.name)
      setImages(imgs.filter(i => isOwn || i.visibility === 'public'))
      setLoading(false)
    }
    load()
  }, [targetId, isOwn])

  const handleAvatarUpload = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    setAvatarUploading(true)
    try {
      const { secure_url } = await uploadToCloudinary(f, () => {})
      const updated = await userService.updateProfile(user.id, { avatar: secure_url })
      setProfile(updated)
      await refreshProfile()
      toast.success('Avatar updated!')
    } catch {
      toast.error('Failed to upload avatar')
    }
    setAvatarUploading(false)
  }

  const handleSave = async () => {
    if (!editName.trim()) return
    setSaving(true)
    try {
      const updated = await userService.updateProfile(user.id, { name: editName })
      setProfile(updated)
      await refreshProfile()
      setEditing(false)
      toast.success('Profile updated!')
    } catch {
      toast.error('Update failed')
    }
    setSaving(false)
  }

  const totalLikes = images.reduce((s, i) => s + (i.likes || 0), 0)
  const totalDownloads = images.reduce((s, i) => s + (i.download_count || 0), 0)

  if (loading) {
    return (
      <div className="p-6 max-w-4xl mx-auto animate-pulse">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-24 h-24 rounded-2xl bg-dark-700" />
          <div className="space-y-2">
            <div className="h-6 w-48 bg-dark-700 rounded" />
            <div className="h-4 w-32 bg-dark-700 rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (!profile) return <div className="p-6 text-dark-400">Profile not found</div>

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        {/* Profile header */}
        <div className="card mb-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            {/* Avatar */}
            <div className="relative">
              <img
                src={profile.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`}
                alt={profile.name}
                className="w-24 h-24 rounded-2xl ring-2 ring-neon-blue/30 object-cover"
              />
              {isOwn && (
                <label className={`absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-neon-blue flex items-center justify-center cursor-pointer hover:opacity-90 transition-opacity ${avatarUploading ? 'opacity-50' : ''}`}>
                  {avatarUploading ? (
                    <div className="w-4 h-4 rounded-full border-2 border-dark-900 border-t-transparent animate-spin" />
                  ) : (
                    <Camera size={14} className="text-dark-900" />
                  )}
                  <input type="file" accept="image/*" className="hidden" onChange={handleAvatarUpload} disabled={avatarUploading} />
                </label>
              )}
              <div className={`absolute -top-1 -right-1 w-4 h-4 rounded-full border-2 border-dark-700 ${profile.status_online ? 'bg-neon-green' : 'bg-dark-500'}`} />
            </div>

            {/* Info */}
            <div className="flex-1">
              {editing ? (
                <div className="flex items-center gap-2 mb-2">
                  <input
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    className="input-field max-w-xs text-lg font-semibold py-2"
                  />
                  <button onClick={handleSave} disabled={saving} className="w-9 h-9 rounded-xl bg-neon-green/20 text-neon-green flex items-center justify-center hover:bg-neon-green/30 transition-colors">
                    <Save size={16} />
                  </button>
                  <button onClick={() => setEditing(false)} className="w-9 h-9 rounded-xl bg-dark-600/50 text-dark-400 flex items-center justify-center hover:bg-dark-500/50 transition-colors">
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 mb-1">
                  <h1 className="font-display text-2xl font-bold text-white">{profile.name}</h1>
                  {isOwn && (
                    <button onClick={() => setEditing(true)} className="text-dark-500 hover:text-neon-blue transition-colors">
                      <Edit2 size={16} />
                    </button>
                  )}
                </div>
              )}
              <p className="text-dark-400 text-sm mb-1">{profile.email}</p>
              <p className="text-dark-500 text-xs">
                Joined {formatDistanceToNow(new Date(profile.created_at), { addSuffix: true })}
              </p>
            </div>

            {!isOwn && (
              <Link to={`/messages/${profile.id}`} className="btn-primary flex items-center gap-2 text-sm">
                <MessageCircle size={16} />
                Message
              </Link>
            )}
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-white/5">
            {[
              { label: 'Images', value: images.length, icon: Image, color: 'text-neon-blue' },
              { label: 'Likes', value: totalLikes, icon: Heart, color: 'text-neon-pink' },
              { label: 'Downloads', value: totalDownloads, icon: Download, color: 'text-neon-green' },
            ].map(({ label, value, icon: Icon, color }) => (
              <div key={label} className="text-center">
                <Icon size={18} className={`${color} mx-auto mb-1`} />
                <p className="font-display text-xl font-bold text-white">{value}</p>
                <p className="text-dark-400 text-xs">{label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Images grid */}
        <div>
          <h2 className="font-display font-semibold text-white mb-4">
            {isOwn ? 'Your Images' : `${profile.name}'s Images`}
          </h2>
          {images.length === 0 ? (
            <div className="card text-center py-12">
              <Image size={40} className="text-dark-600 mx-auto mb-3" />
              <p className="text-dark-400 text-sm">No images yet</p>
              {isOwn && (
                <Link to="/upload" className="btn-primary inline-flex mt-4 text-sm">Upload your first image</Link>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {images.map((img, i) => (
                <motion.div
                  key={img.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className="relative group rounded-xl overflow-hidden aspect-square"
                >
                  <img
                    src={getThumbnailUrl(img.image_url)}
                    alt={img.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900/80 via-transparent opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-2">
                    <p className="text-white text-xs font-medium truncate">{img.title}</p>
                    <div className="flex items-center gap-2 text-dark-300 text-xs mt-0.5">
                      <span className="flex items-center gap-0.5"><Heart size={10} /> {img.likes || 0}</span>
                      <span className="flex items-center gap-0.5"><Download size={10} /> {img.download_count || 0}</span>
                    </div>
                  </div>
                  {img.visibility === 'private' && (
                    <div className="absolute top-2 left-2 bg-dark-900/70 text-[10px] text-dark-400 px-1.5 py-0.5 rounded">
                      Private
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
