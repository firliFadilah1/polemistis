import { useState, useEffect, useCallback, useRef } from 'react'
import { motion } from 'framer-motion'
import { Search, Filter, Image, X } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { imageService } from '../services/images'
import { getThumbnailUrl } from '../services/cloudinary'
import { ImageModal } from '../components/gallery/ImageModal'
import { Heart, Download } from 'lucide-react'
import { useInView } from 'react-intersection-observer'

const TAGS = ['nature', 'photography', 'art', 'travel', 'food', 'architecture', 'portrait', 'abstract', 'wildlife', 'street']
const PAGE_SIZE = 20

const ImageCard = ({ image, liked, onClick }) => (
  <div className="masonry-item group relative rounded-xl overflow-hidden cursor-pointer" onClick={() => onClick(image)}>
    <img
      src={getThumbnailUrl(image.image_url)}
      alt={image.title}
      className="w-full object-cover group-hover:scale-105 transition-transform duration-500"
      loading="lazy"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-dark-900/90 via-dark-900/20 to-transparent opacity-0 group-hover:opacity-100 transition-all duration-300">
      <div className="absolute bottom-0 left-0 right-0 p-3">
        <p className="text-white font-medium text-sm truncate">{image.title}</p>
        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center gap-1">
            <img src={image.users?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${image.users?.id}`}
              className="w-5 h-5 rounded-full" alt="" />
            <span className="text-dark-300 text-xs">{image.users?.name}</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-dark-300 flex items-center gap-1">
              <Heart size={11} fill={liked ? '#FF006E' : 'none'} className={liked ? 'text-neon-pink' : ''} />
              {image.likes || 0}
            </span>
            <span className="text-xs text-dark-300 flex items-center gap-1">
              <Download size={11} /> {image.download_count || 0}
            </span>
          </div>
        </div>
      </div>
    </div>
    {liked && (
      <div className="absolute top-2 right-2">
        <Heart size={14} fill="#FF006E" className="text-neon-pink" />
      </div>
    )}
  </div>
)

export default function GalleryPage() {
  const { user } = useAuth()
  const [images, setImages] = useState([])
  const [likedIds, setLikedIds] = useState(new Set())
  const [selected, setSelected] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  const [search, setSearch] = useState('')
  const [activeTag, setActiveTag] = useState('')
  const [offset, setOffset] = useState(0)
  const searchDebounce = useRef(null)

  const { ref: bottomRef, inView } = useInView({ threshold: 0.1 })

  const loadImages = useCallback(async (reset = false) => {
    const currentOffset = reset ? 0 : offset
    if (!reset && loadingMore) return

    reset ? setLoading(true) : setLoadingMore(true)

    try {
      const data = await imageService.getPublic({
        limit: PAGE_SIZE,
        offset: currentOffset,
        search,
        tag: activeTag,
      })
      if (reset) {
        setImages(data)
        setOffset(PAGE_SIZE)
      } else {
        setImages(prev => [...prev, ...data])
        setOffset(prev => prev + PAGE_SIZE)
      }
      setHasMore(data.length === PAGE_SIZE)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [search, activeTag, offset, loadingMore])

  const loadLikes = useCallback(async () => {
    if (!user) return
    const ids = await imageService.getUserLikes(user.id)
    setLikedIds(new Set(ids))
  }, [user])

  // Initial + filter change
  useEffect(() => {
    setOffset(0)
    setHasMore(true)
    loadImages(true)
  }, [search, activeTag])

  useEffect(() => { loadLikes() }, [loadLikes])

  // Infinite scroll
  useEffect(() => {
    if (inView && hasMore && !loading && !loadingMore) {
      loadImages(false)
    }
  }, [inView])

  const handleSearch = (val) => {
    clearTimeout(searchDebounce.current)
    searchDebounce.current = setTimeout(() => setSearch(val), 400)
  }

  const handleLikeToggle = (imageId, nowLiked) => {
    setLikedIds(prev => {
      const next = new Set(prev)
      nowLiked ? next.add(imageId) : next.delete(imageId)
      return next
    })
    setImages(prev => prev.map(img =>
      img.id === imageId ? { ...img, likes: (img.likes || 0) + (nowLiked ? 1 : -1) } : img
    ))
  }

  const handleDelete = (imageId) => {
    setImages(prev => prev.filter(img => img.id !== imageId))
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Gallery</h1>
          <p className="text-dark-400 text-sm">{images.length} images</p>
        </div>

        {/* Search */}
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-dark-400" />
          <input
            type="text"
            placeholder="Search images..."
            className="input-field pl-10 max-w-sm"
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tag Filter */}
      <div className="flex gap-2 flex-wrap mb-6">
        <button
          onClick={() => setActiveTag('')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
            activeTag === '' ? 'border-neon-blue/50 bg-neon-blue/10 text-neon-blue' : 'border-white/10 text-dark-400 hover:text-white'
          }`}
        >
          All
        </button>
        {TAGS.map(tag => (
          <button
            key={tag}
            onClick={() => setActiveTag(activeTag === tag ? '' : tag)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              activeTag === tag ? 'border-neon-purple/50 bg-neon-purple/10 text-neon-purple' : 'border-white/10 text-dark-400 hover:text-white'
            }`}
          >
            #{tag}
          </button>
        ))}
      </div>

      {/* Gallery */}
      {loading ? (
        <div className="masonry-grid">
          {[...Array(12)].map((_, i) => (
            <div key={i} className="masonry-item bg-dark-700/50 rounded-xl animate-pulse" style={{ height: `${150 + Math.random() * 200}px` }} />
          ))}
        </div>
      ) : images.length === 0 ? (
        <div className="text-center py-20">
          <Image size={48} className="text-dark-600 mx-auto mb-4" />
          <h3 className="text-white font-medium mb-1">No images found</h3>
          <p className="text-dark-400 text-sm">Try a different search or filter</p>
          {activeTag && (
            <button onClick={() => setActiveTag('')} className="mt-4 btn-ghost flex items-center gap-2 mx-auto">
              <X size={14} /> Clear filter
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="masonry-grid">
            {images.map((image, i) => (
              <motion.div
                key={image.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(i * 0.03, 0.5) }}
              >
                <ImageCard
                  image={image}
                  liked={likedIds.has(image.id)}
                  onClick={setSelected}
                />
              </motion.div>
            ))}
          </div>

          {/* Infinite scroll trigger */}
          <div ref={bottomRef} className="py-8 flex items-center justify-center">
            {loadingMore && (
              <div className="flex items-center gap-3 text-dark-400">
                <div className="w-5 h-5 rounded-full border-2 border-neon-blue border-t-transparent animate-spin" />
                <span className="text-sm">Loading more...</span>
              </div>
            )}
            {!hasMore && images.length > 0 && (
              <p className="text-dark-500 text-sm">You've seen all {images.length} images ✨</p>
            )}
          </div>
        </>
      )}

      {/* Modal */}
      {selected && (
        <ImageModal
          image={selected}
          liked={likedIds.has(selected.id)}
          onClose={() => setSelected(null)}
          onDelete={handleDelete}
          onLikeToggle={handleLikeToggle}
        />
      )}
    </div>
  )
}
