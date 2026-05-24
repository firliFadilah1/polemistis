import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { motion, AnimatePresence } from 'framer-motion'
import { Upload, X, Image, Tag, Eye, EyeOff, Check } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { uploadToCloudinary } from '../services/cloudinary'
import { imageService } from '../services/images'
import toast from 'react-hot-toast'

export default function UploadPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, formState: { errors } } = useForm()

  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [progress, setProgress] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [visibility, setVisibility] = useState('public')

  const handleFile = (f) => {
    if (!f || !f.type.startsWith('image/')) {
      toast.error('Please select an image file')
      return
    }
    if (f.size > 10 * 1024 * 1024) {
      toast.error('File must be under 10MB')
      return
    }
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const onDrop = useCallback((e) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) handleFile(f)
  }, [])

  const onDragOver = (e) => { e.preventDefault(); setDragging(true) }
  const onDragLeave = () => setDragging(false)

  const onSubmit = async (data) => {
    if (!file) { toast.error('Please select an image'); return }
    setUploading(true)

    try {
      const cloudResult = await uploadToCloudinary(file, setProgress)

      const tags = data.tags ? data.tags.split(',').map(t => t.trim()).filter(Boolean) : []

      await imageService.create({
        user_id: user.id,
        title: data.title,
        description: data.description || '',
        image_url: cloudResult.secure_url,
        public_id: cloudResult.public_id,
        tag: tags,
        visibility,
        likes: 0,
        download_count: 0,
      })

      toast.success('Image uploaded successfully! 🎉')
      navigate('/gallery')
    } catch (err) {
      toast.error(err.message || 'Upload failed')
      setProgress(0)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-white mb-1">Upload Image</h1>
        <p className="text-dark-400 text-sm mb-8">Share your creativity with the world</p>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Drop Zone */}
          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            className={`relative rounded-2xl border-2 border-dashed transition-all duration-300 overflow-hidden
              ${dragging ? 'border-neon-blue bg-neon-blue/5 scale-[1.01]' : 'border-white/10 bg-dark-700/30'}
              ${preview ? 'aspect-video' : 'aspect-video'}`}
          >
            {preview ? (
              <>
                <img src={preview} alt="preview" className="w-full h-full object-contain" />
                <div className="absolute inset-0 bg-dark-900/40 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center">
                  <label className="cursor-pointer bg-dark-800/80 text-white px-4 py-2 rounded-lg text-sm">
                    Change Image
                    <input type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
                  </label>
                </div>
                <button
                  type="button"
                  onClick={() => { setFile(null); setPreview(null) }}
                  className="absolute top-3 right-3 w-8 h-8 bg-dark-900/80 rounded-full flex items-center justify-center hover:bg-neon-pink/20 transition-colors"
                >
                  <X size={16} className="text-white" />
                </button>
              </>
            ) : (
              <label className="absolute inset-0 flex flex-col items-center justify-center cursor-pointer group">
                <motion.div
                  animate={{ y: dragging ? -8 : 0 }}
                  className="w-16 h-16 rounded-2xl bg-dark-600/50 flex items-center justify-center mb-4 group-hover:bg-neon-blue/10 transition-colors"
                >
                  <Upload size={28} className={`${dragging ? 'text-neon-blue' : 'text-dark-400'} group-hover:text-neon-blue transition-colors`} />
                </motion.div>
                <p className="text-white font-medium mb-1">Drop your image here</p>
                <p className="text-dark-400 text-sm">or <span className="text-neon-blue">browse files</span></p>
                <p className="text-dark-500 text-xs mt-2">PNG, JPG, GIF, WebP up to 10MB</p>
                <input type="file" accept="image/*" className="hidden" onChange={e => handleFile(e.target.files[0])} />
              </label>
            )}
          </div>

          {/* Upload Progress */}
          <AnimatePresence>
            {uploading && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-dark-400">Uploading to Cloudinary...</span>
                  <span className="text-neon-blue font-mono">{progress}%</span>
                </div>
                <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-neon-blue to-neon-purple rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ ease: 'easeOut' }}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Form Fields */}
          <div className="card space-y-4">
            <div>
              <label className="text-sm text-dark-400 mb-1.5 block">Title *</label>
              <input
                {...register('title', { required: 'Title is required' })}
                placeholder="Give your image a title..."
                className="input-field"
              />
              {errors.title && <p className="text-neon-pink text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="text-sm text-dark-400 mb-1.5 block">Description</label>
              <textarea
                {...register('description')}
                placeholder="Tell people about this image..."
                rows={3}
                className="input-field resize-none"
              />
            </div>

            <div>
              <label className="text-sm text-dark-400 mb-1.5 flex items-center gap-1.5">
                <Tag size={14} /> Tags (comma-separated)
              </label>
              <input
                {...register('tags')}
                placeholder="nature, photography, landscape..."
                className="input-field"
              />
            </div>

            {/* Visibility */}
            <div>
              <label className="text-sm text-dark-400 mb-2 block">Visibility</label>
              <div className="flex gap-3">
                {[
                  { v: 'public', icon: Eye, label: 'Public', desc: 'Everyone can see' },
                  { v: 'private', icon: EyeOff, label: 'Private', desc: 'Only you can see' },
                ].map(({ v, icon: Icon, label, desc }) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setVisibility(v)}
                    className={`flex-1 p-3 rounded-xl border transition-all duration-200 text-left ${
                      visibility === v
                        ? 'border-neon-blue/50 bg-neon-blue/10 text-neon-blue'
                        : 'border-white/10 text-dark-400 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-0.5">
                      <Icon size={14} />
                      <span className="font-medium text-sm">{label}</span>
                      {visibility === v && <Check size={12} className="ml-auto" />}
                    </div>
                    <p className="text-xs opacity-70">{desc}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading || !file}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            {uploading ? (
              <>
                <div className="w-4 h-4 rounded-full border-2 border-dark-900 border-t-transparent animate-spin" />
                Uploading... {progress}%
              </>
            ) : (
              <>
                <Upload size={18} />
                Upload Image
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  )
}
