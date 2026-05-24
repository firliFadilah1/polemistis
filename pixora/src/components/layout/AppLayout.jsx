import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Home, Image, Upload, MessageCircle, User, LogOut, 
  Sun, Moon, Menu, X, Zap, Bell
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useTheme } from '../../context/ThemeContext'
import { authService } from '../../services/auth'
import { messageService } from '../../services/messages'
import toast from 'react-hot-toast'

const navItems = [
  { to: '/home', icon: Home, label: 'Dashboard' },
  { to: '/gallery', icon: Image, label: 'Gallery' },
  { to: '/upload', icon: Upload, label: 'Upload' },
  { to: '/messages', icon: MessageCircle, label: 'Messages' },
  { to: '/profile', icon: User, label: 'Profile' },
]

export const AppLayout = () => {
  const { user, profile } = useAuth()
  const { dark, toggle } = useTheme()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (user) {
      messageService.getUnreadCount(user.id).then(setUnread)
      const sub = messageService.subscribeToMessages(user.id, () => {
        setUnread(n => n + 1)
      })
      return () => sub.unsubscribe()
    }
  }, [user])

  useEffect(() => { setMobileOpen(false) }, [location])

  const handleLogout = async () => {
    try {
      await authService.logout()
      navigate('/login')
    } catch {
      toast.error('Logout failed')
    }
  }

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-6 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center flex-shrink-0">
          <Zap size={16} className="text-dark-900" />
        </div>
        {!collapsed && (
          <span className="font-display font-bold text-xl text-gradient">Pixora</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2 space-y-1">
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink key={to} to={to} className={({ isActive }) => 
            `sidebar-link ${isActive ? 'active' : ''} ${collapsed ? 'justify-center' : ''}`
          }>
            <div className="relative">
              <Icon size={20} />
              {label === 'Messages' && unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-neon-pink rounded-full text-[10px] flex items-center justify-center text-white font-bold">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </div>
            {!collapsed && <span className="font-medium text-sm">{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-2 pb-4 space-y-2 border-t border-white/5 pt-4">
        <button onClick={toggle} className={`sidebar-link w-full ${collapsed ? 'justify-center' : ''}`}>
          {dark ? <Sun size={20} /> : <Moon size={20} />}
          {!collapsed && <span className="text-sm">Theme</span>}
        </button>

        {/* Profile */}
        <div className={`flex items-center gap-3 px-4 py-3 ${collapsed ? 'justify-center' : ''}`}>
          <img
            src={profile?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.email}`}
            alt="avatar"
            className="w-8 h-8 rounded-full ring-2 ring-neon-blue/30 flex-shrink-0"
          />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{profile?.name || 'User'}</p>
              <p className="text-xs text-dark-400 truncate">{user?.email}</p>
            </div>
          )}
        </div>

        <button onClick={handleLogout} className={`sidebar-link w-full text-neon-pink ${collapsed ? 'justify-center' : ''}`}>
          <LogOut size={20} />
          {!collapsed && <span className="text-sm">Logout</span>}
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex h-screen bg-dark-900 bg-mesh overflow-hidden">
      {/* Desktop Sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.3, ease: 'easeInOut' }}
        className="hidden md:flex flex-col glass border-r border-white/5 relative z-20 flex-shrink-0"
      >
        <button
          onClick={() => setCollapsed(c => !c)}
          className="absolute -right-3 top-8 w-6 h-6 rounded-full bg-dark-600 border border-white/10 flex items-center justify-center hover:border-neon-blue/50 transition-colors z-10"
        >
          <motion.div animate={{ rotate: collapsed ? 0 : 180 }}>
            <Menu size={12} className="text-dark-400" />
          </motion.div>
        </button>
        <SidebarContent />
      </motion.aside>

      {/* Mobile overlay */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-30 md:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }} animate={{ x: 0 }} exit={{ x: -280 }}
              transition={{ type: 'spring', damping: 25 }}
              className="fixed left-0 top-0 h-full w-64 glass z-40 md:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile topbar */}
        <div className="md:hidden flex items-center justify-between px-4 py-3 glass border-b border-white/5">
          <button onClick={() => setMobileOpen(true)}>
            <Menu size={22} className="text-dark-400" />
          </button>
          <span className="font-display font-bold text-gradient text-lg">Pixora</span>
          <div className="relative">
            <Bell size={22} className="text-dark-400" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-neon-pink rounded-full text-[10px] flex items-center justify-center">
                {unread}
              </span>
            )}
          </div>
        </div>

        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
