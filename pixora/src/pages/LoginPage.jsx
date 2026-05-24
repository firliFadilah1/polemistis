import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import { Eye, EyeOff, Mail, Lock, User, Zap, ArrowRight } from 'lucide-react'
import { authService } from '../services/auth'
import toast from 'react-hot-toast'

export default function LoginPage() {
  const [mode, setMode] = useState('login') // login | register | forgot
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const { register, handleSubmit, reset, formState: { errors } } = useForm()

  const onSubmit = async (data) => {
    setLoading(true)
    try {
      if (mode === 'login') {
        await authService.login(data)
        toast.success('Welcome back! ✨')
      } else if (mode === 'register') {
        await authService.register(data)
        toast.success('Account created! Check your email to verify.')
      } else {
        await authService.resetPassword(data.email)
        toast.success('Password reset link sent to your email')
        setMode('login')
      }
    } catch (err) {
      toast.error(err.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (m) => { setMode(m); reset() }

  return (
    <div className="min-h-screen bg-dark-900 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-blue/5 rounded-full blur-3xl animate-pulse-slow" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-purple/5 rounded-full blur-3xl animate-pulse-slow" style={{ animationDelay: '2s' }} />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-neon-pink/3 rounded-full blur-3xl" />
        {/* Grid pattern */}
        <div className="absolute inset-0 opacity-[0.02]"
          style={{ backgroundImage: 'linear-gradient(#00D4FF 1px, transparent 1px), linear-gradient(90deg, #00D4FF 1px, transparent 1px)', backgroundSize: '60px 60px' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className="inline-flex items-center gap-3 mb-4"
          >
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-neon-blue to-neon-purple flex items-center justify-center shadow-[0_0_30px_rgba(0,212,255,0.4)]">
              <Zap size={24} className="text-dark-900" />
            </div>
            <span className="font-display text-3xl font-bold text-gradient">Pixora</span>
          </motion.div>
          <p className="text-dark-400 text-sm">Share images. Connect with people.</p>
        </div>

        {/* Card */}
        <div className="glass rounded-3xl p-8 neon-border">
          {/* Mode tabs */}
          {mode !== 'forgot' && (
            <div className="flex gap-1 bg-dark-800/50 rounded-xl p-1 mb-6">
              {['login', 'register'].map(m => (
                <button
                  key={m}
                  onClick={() => switchMode(m)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    mode === m 
                      ? 'bg-gradient-to-r from-neon-blue to-neon-purple text-dark-900' 
                      : 'text-dark-400 hover:text-white'
                  }`}
                >
                  {m === 'login' ? 'Sign In' : 'Register'}
                </button>
              ))}
            </div>
          )}

          <AnimatePresence mode="wait">
            <motion.form
              key={mode}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
            >
              {mode === 'forgot' && (
                <div className="text-center mb-4">
                  <h3 className="font-display text-xl font-bold text-white mb-1">Reset Password</h3>
                  <p className="text-dark-400 text-sm">Enter your email to receive a reset link</p>
                </div>
              )}

              {mode === 'register' && (
                <div>
                  <div className="relative">
                    <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400" />
                    <input
                      {...register('name', { required: 'Name is required' })}
                      placeholder="Full name"
                      className="input-field pl-10"
                    />
                  </div>
                  {errors.name && <p className="text-neon-pink text-xs mt-1">{errors.name.message}</p>}
                </div>
              )}

              <div>
                <div className="relative">
                  <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400" />
                  <input
                    {...register('email', { required: 'Email required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })}
                    type="email"
                    placeholder="Email address"
                    className="input-field pl-10"
                  />
                </div>
                {errors.email && <p className="text-neon-pink text-xs mt-1">{errors.email.message}</p>}
              </div>

              {mode !== 'forgot' && (
                <div>
                  <div className="relative">
                    <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400" />
                    <input
                      {...register('password', { required: 'Password required', minLength: { value: 6, message: 'Min 6 chars' } })}
                      type={showPass ? 'text' : 'password'}
                      placeholder="Password"
                      className="input-field pl-10 pr-10"
                    />
                    <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white">
                      {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {errors.password && <p className="text-neon-pink text-xs mt-1">{errors.password.message}</p>}
                </div>
              )}

              {mode === 'login' && (
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-sm text-dark-400 cursor-pointer">
                    <input type="checkbox" className="rounded" />
                    Remember me
                  </label>
                  <button type="button" onClick={() => switchMode('forgot')} className="text-sm text-neon-blue hover:underline">
                    Forgot password?
                  </button>
                </div>
              )}

              <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
                {loading ? (
                  <div className="w-5 h-5 rounded-full border-2 border-dark-900 border-t-transparent animate-spin" />
                ) : (
                  <>
                    {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Create Account' : 'Send Reset Link'}
                    <ArrowRight size={16} />
                  </>
                )}
              </button>

              {mode === 'forgot' && (
                <button type="button" onClick={() => switchMode('login')} className="w-full text-center text-sm text-dark-400 hover:text-white">
                  ← Back to Sign In
                </button>
              )}
            </motion.form>
          </AnimatePresence>
        </div>

        <p className="text-center text-dark-400 text-xs mt-6">
          By using Pixora you agree to our Terms & Privacy Policy
        </p>
      </motion.div>
    </div>
  )
}
