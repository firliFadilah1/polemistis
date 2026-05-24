import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Heart, Download, Share2, Trash2, Edit2, ExternalLink, MessageCircle, User } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { imageService } from '../../services/images'
import { formatDistanceToNow } from 'date-fns'
import toast from 'react-hot-toast'

export const ImageModal = ({ image, onClose, onDelete, onLikeToggle, liked }) => {
  const { user } = useAuth()
  const [likeCount, setLikeCount] = useState(image.likes || 0)
  const [isLiked, setIsLiked] = useState(liked)
  const [liking, setLiking] = useState(false)
  const [editing, setEditing] = useState(false)
  const [editTitle, setEditTitle] = useState(image.title)
  const [editDesc, setEditDesc] = useState(image.description)

  const isOwner = user?.id === image.user_id

  const handleLike = async () => {
    if (!user || liking) return
    setLiking(true)
    const newLiked = !isLiked
    setIsLiked(newLiked)
    setLikeCount(c => newLiked ? c + 1 : c - 1)
    try {
      await imageService.toggleLike(image.id, user.id)
      onLikeToggle?.(image.id, newLiked)
    } catch {
      setIsLiked(!newLiked)
      setLikeCount(c => newLiked ? c - 1 : c + 1)
    }
    setLiking(false)
  }

  const handleDownload = async () => {
    try {
      const response = await fetch(image.image_url)
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${image.title || 'image'}.jpg`
      a.click()
      URL.revokeObjectURL(url)
      await imageService.incrementDownload(image.id)
      toast.success('Download started!')
    } catch {
      toast.error('Download failed')
    }
  }

  const handleShare = () => {
    const shareUrl = image.image_url
    if (navigator.share) {
      navigator.share({ title: image.title, url: shareUrl })
    } else {
      navigator.clipboard.writeText(shareUrl)
      toast.success('Image URL copied!')
    }
  }

  const handleShareWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(`Check out this image: ${image.title}\n${image.image_url}`)}`, '_blank')
  }

  const handleDelete = async () => {
    if (!confirm('Delete this image?')) return
    try {
      await imageService.delete(image.id)
      toast.success('Image deleted')
      onDelete?.(image.id)
      onClose()
    } catch {
      toast.error('Failed to delete')
    }
  }

  const handleEdit = async () => {
    if (!editing) { setEditing(true); return }
    try {
      await imageService.update(image.id, { title: editTitle, description: editDesc })
      toast.success('Updated!')
      setEditing(false)
    } catch {
      toast.error('Update failed')
    }
  }

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [onClose])

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <div className="absolute inset-0 bg-dark-900/90 backdrop-blur-sm" onClick={onClose} />

        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          transition={{ type: 'spring', damping: 25 }}
          className="relative z-10 w-full max-w-4xl max-h-[90vh] glass rounded-2xl overflow-hidden flex flex-col md:flex-row"
        >
          {/* Image */}
          <div className="flex-1 bg-dark-800/50 flex items-center justify-center min-h-[300px] md:min-h-0">
            <img
              src={image.image_url}
              alt={image.title}
              className="max-w-full max-h-[60vh] md:max-h-[90vh] object-contain"
            />
          </div>

          {/* Sidebar */}
          <div className="w-full md:w-72 flex flex-col border-t md:border-t-0 md:border-l border-white/5">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-white/5">
              <div className="flex items-center gap-2">
                <img
                  src={image.users?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${image.users?.email}`}
                  className="w-8 h-8 rounded-full"
                  alt={image.users?.name}
                />
                <div>
                  <p className="text-sm font-medium text-white">{image.users?.name || 'Unknown'}</p>
                  <p className="text-xs text-dark-400">
                    {formatDistanceToNow(new Date(image.created_at), { addSuffix: true })}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-dark-600/50 flex items-center justify-center hover:bg-dark-500/50 transition-colors">
                <X size={16} className="text-dark-400" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {editing ? (
                <div className="space-y-2">
                  <input
                    value={editTitle}
                    onChange={e => setEditTitle(e.target.value)}
                    className="input-field text-sm"
                    placeholder="Title"
                  />
                  <textarea
                    value={editDesc}
                    onChange={e => setEditDesc(e.target.value)}
                    className="input-field text-sm resize-none"
                    rows={3}
                    placeholder="Description"
                  />
                </div>
              ) : (
                <>
                  <h3 className="font-display font-semibold text-white text-lg">{editTitle}</h3>
                  {editDesc && <p className="text-dark-400 text-sm">{editDesc}</p>}
                </>
              )}

              {image.tag?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {image.tag.map(t => (
                    <span key={t} className="px-2 py-0.5 rounded-full bg-neon-blue/10 text-neon-blue text-xs border border-neon-blue/20">
                      #{t}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div className="bg-dark-700/50 rounded-lg p-2 text-center">
                  <p className="text-white font-medium">{likeCount}</p>
                  <p className="text-dark-400 text-xs">Likes</p>
                </div>
                <div className="bg-dark-700/50 rounded-lg p-2 text-center">
                  <p className="text-white font-medium">{image.download_count || 0}</p>
                  <p className="text-dark-400 text-xs">Downloads</p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="p-4 border-t border-white/5 space-y-2">
              <div className="flex gap-2">
                <button
                  onClick={handleLike}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border transition-all text-sm font-medium ${
                    isLiked ? 'border-neon-pink/50 bg-neon-pink/10 text-neon-pink' : 'border-white/10 text-dark-400 hover:border-white/20 hover:text-white'
                  }`}
                >
                  <Heart size={16} fill={isLiked ? 'currentColor' : 'none'} />
                  {likeCount}
                </button>
                <button onClick={handleDownload} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-dark-400 hover:text-white hover:border-white/20 transition-all text-sm">
                  <Download size={16} />
                  Save
                </button>
              </div>

              <div className="flex gap-2">
                <button onClick={handleShare} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-white/10 text-dark-400 hover:text-white hover:border-white/20 transition-all text-sm">
                  <Share2 size={16} />
                  Share
                </button>
                <button onClick={handleShareWhatsApp} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-green-500/20 text-green-400 hover:bg-green-500/10 transition-all text-sm">
                  <ExternalLink size={16} />
                  WhatsApp
                </button>
              </div>

              {!isOwner && image.users && (
                <Link
                  to={`/messages/${image.users.id}`}
                  className="flex items-center justify-center gap-2 py-2.5 rounded-xl border border-neon-purple/20 text-neon-purple hover:bg-neon-purple/10 transition-all text-sm w-full"
                >
                  <MessageCircle size={16} />
                  Message {image.users.name}
                </Link>
              )}

              {isOwner && (
                <div className="flex gap-2">
                  <button onClick={handleEdit} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-neon-blue/20 text-neon-blue hover:bg-neon-blue/10 transition-all text-sm">
                    <Edit2 size={16} />
                    {editing ? 'Save' : 'Edit'}
                  </button>
                  <button onClick={handleDelete} className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border border-neon-pink/20 text-neon-pink hover:bg-neon-pink/10 transition-all text-sm">
                    <Trash2 size={16} />
                    Delete
                  </button>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
