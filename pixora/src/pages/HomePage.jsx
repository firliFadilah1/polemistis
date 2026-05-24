import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Upload, Image, MessageCircle, Heart, Download, TrendingUp, Clock, ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { imageService } from '../services/images'
import { messageService } from '../services/messages'
import { getThumbnailUrl } from '../services/cloudinary'
import { formatDistanceToNow } from 'date-fns'

const StatCard = ({ icon: Icon, label, value, color, delay }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay, duration: 0.5 }}
    className="card glass-hover group"
  >
    <div className="flex items-center justify-between mb-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color}`}>
        <Icon size={20} />
      </div>
      <TrendingUp size={16} className="text-neon-green opacity-60" />
    </div>
    <p className="text-3xl font-display font-bold text-white mb-1">{value}</p>
    <p className="text-dark-400 text-sm">{label}</p>
  </motion.div>
)

const QuickAction = ({ to, icon: Icon, label, desc, gradient, delay }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.95 }}
    animate={{ opacity: 1, scale: 1 }}
    transition={{ delay, duration: 0.4 }}
  >
    <Link to={to} className="card glass-hover flex items-center gap-4 group cursor-pointer">
      <div className={`w-12 h-12 rounded-2xl ${gradient} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-200`}>
        <Icon size={22} className="text-dark-900" />
      </div>
      <div className="flex-1">
        <p className="font-semibold text-white text-sm">{label}</p>
        <p className="text-dark-400 text-xs">{desc}</p>
      </div>
      <ArrowRight size={16} className="text-dark-400 group-hover:text-white group-hover:translate-x-1 transition-all duration-200" />
    </Link>
  </motion.div>
)

export default function HomePage() {
  const { user, profile } = useAuth()
  const [images, setImages] = useState([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    const load = async () => {
      const [imgs, unreads] = await Promise.all([
        imageService.getUserImages(user.id),
        messageService.getUnreadCount(user.id),
      ])
      setImages(imgs)
      setUnread(unreads)
      setLoading(false)
    }
    load()
  }, [user])

  const totalLikes = images.reduce((s, i) => s + (i.likes || 0), 0)
  const totalDownloads = images.reduce((s, i) => s + (i.download_count || 0), 0)
  const recentImages = images.slice(0, 6)

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-4 mb-8"
      >
        <img
          src={profile?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
          alt="avatar"
          className="w-16 h-16 rounded-2xl ring-2 ring-neon-blue/30"
        />
        <div>
          <p className="text-dark-400 text-sm">{greeting} 👋</p>
          <h1 className="font-display text-2xl font-bold text-white">{profile?.name || 'Welcome back'}</h1>
          <p className="text-dark-400 text-sm">{user?.email}</p>
        </div>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Image} label="Images Uploaded" value={loading ? '—' : images.length} color="bg-neon-blue/20 text-neon-blue" delay={0.1} />
        <StatCard icon={MessageCircle} label="Unread Messages" value={loading ? '—' : unread} color="bg-neon-purple/20 text-neon-purple" delay={0.15} />
        <StatCard icon={Heart} label="Total Likes" value={loading ? '—' : totalLikes} color="bg-neon-pink/20 text-neon-pink" delay={0.2} />
        <StatCard icon={Download} label="Downloads" value={loading ? '—' : totalDownloads} color="bg-neon-green/20 text-neon-green" delay={0.25} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1 space-y-3">
          <h2 className="font-display font-semibold text-white mb-4">Quick Actions</h2>
          <QuickAction to="/upload" icon={Upload} label="Upload Image" desc="Share a new photo" gradient="bg-gradient-to-br from-neon-blue to-neon-purple" delay={0.3} />
          <QuickAction to="/gallery" icon={Image} label="Browse Gallery" desc="Explore all photos" gradient="bg-gradient-to-br from-neon-purple to-neon-pink" delay={0.35} />
          <QuickAction to="/messages" icon={MessageCircle} label="Messages" desc={unread > 0 ? `${unread} unread` : 'Chat with people'} gradient="bg-gradient-to-br from-neon-pink to-neon-green" delay={0.4} />
        </div>

        {/* Recent Uploads */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-semibold text-white">Recent Uploads</h2>
            <Link to="/gallery" className="text-neon-blue text-sm hover:underline flex items-center gap-1">
              View all <ArrowRight size={14} />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="aspect-square bg-dark-700/50 rounded-xl animate-pulse" />
              ))}
            </div>
          ) : recentImages.length === 0 ? (
            <div className="card text-center py-12">
              <Image size={40} className="text-dark-500 mx-auto mb-3" />
              <p className="text-dark-400">No uploads yet</p>
              <Link to="/upload" className="btn-primary inline-flex mt-4 text-sm">Upload your first image</Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {recentImages.map((img, i) => (
                <motion.div
                  key={img.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * i }}
                  className="relative group rounded-xl overflow-hidden aspect-square cursor-pointer"
                >
                  <img
                    src={getThumbnailUrl(img.image_url)}
                    alt={img.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-dark-900/80 via-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-2">
                    <p className="text-white text-xs font-medium truncate">{img.title}</p>
                    <div className="flex items-center gap-1 text-dark-300 text-xs">
                      <Clock size={10} />
                      <span>{formatDistanceToNow(new Date(img.created_at), { addSuffix: true })}</span>
                    </div>
                  </div>
                  {img.visibility === 'private' && (
                    <div className="absolute top-2 right-2 bg-dark-900/80 rounded px-1.5 py-0.5 text-[10px] text-dark-400">
                      Private
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
