# 🚀 Pixora — Full Stack Image Sharing & Messaging App

Modern image sharing platform with real-time messaging, built with React + Supabase + Cloudinary.

![Tech Stack](https://img.shields.io/badge/React-18-blue) ![Supabase](https://img.shields.io/badge/Supabase-Realtime-green) ![Cloudinary](https://img.shields.io/badge/Cloudinary-CDN-orange) ![TailwindCSS](https://img.shields.io/badge/Tailwind-v3-cyan)

---

## ✨ Features

- 🔐 **Auth** — Email/Password login, register, forgot password (Supabase Auth)
- 🖼️ **Image Upload** — Drag & drop with Cloudinary CDN, progress bar, tags, public/private
- 🎨 **Gallery** — Masonry grid, infinite scroll, search, tag filter, likes, download, share
- 💬 **Real-time Chat** — 2-way messaging, typing indicator, read receipts, emoji, image sharing
- 👤 **Profile** — Avatar upload, edit name, view your images & stats
- 🌓 **Dark/Light Mode** — System-aware theme toggle
- 📱 **Fully Responsive** — Mobile-first, works on all devices

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite |
| Styling | TailwindCSS v3 |
| Routing | React Router v6 |
| Forms | React Hook Form |
| Animations | Framer Motion |
| Backend | Supabase (Auth + DB + Realtime) |
| Storage | Cloudinary |
| Icons | Lucide React |
| Notifications | React Hot Toast |

---

## 🚀 Quick Start

### 1. Clone & Install
```bash
git clone <your-repo>
cd pixora
npm install
```

### 2. Set up Supabase
1. Create a project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase-schema.sql`
3. Go to **Settings → API** and copy your `Project URL` and `anon key`

### 3. Set up Cloudinary
1. Create an account at [cloudinary.com](https://cloudinary.com)
2. Go to **Settings → Upload** and create an **Upload Preset** (set to "Unsigned")
3. Note your **Cloud Name**, **API Key**, and **Upload Preset**

### 4. Configure Environment Variables
```bash
cp .env.example .env
```

Fill in your `.env`:
```env
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key

VITE_CLOUDINARY_CLOUD_NAME=your-cloud-name
VITE_CLOUDINARY_UPLOAD_PRESET=your-upload-preset
VITE_CLOUDINARY_API_KEY=your-api-key
```

### 5. Run
```bash
npm run dev
```

Visit `http://localhost:5173` 🎉

---

## 📁 Project Structure

```
src/
├── components/
│   ├── auth/          # Auth components
│   ├── gallery/       # ImageModal, ImageCard
│   ├── layout/        # AppLayout, Sidebar
│   └── ui/            # Shared UI components
├── context/
│   ├── AuthContext.jsx    # User auth state
│   └── ThemeContext.jsx   # Dark/light mode
├── hooks/             # Custom React hooks
├── lib/
│   └── supabase.js    # Supabase client
├── pages/
│   ├── LoginPage.jsx
│   ├── HomePage.jsx
│   ├── UploadPage.jsx
│   ├── GalleryPage.jsx
│   ├── MessagesPage.jsx
│   └── ProfilePage.jsx
├── routes/
│   └── ProtectedRoute.jsx
├── services/
│   ├── auth.js
│   ├── cloudinary.js
│   ├── images.js
│   ├── messages.js
│   └── users.js
└── utils/
```

---

## 📊 Database Schema

### `users`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key (from auth) |
| name | text | Display name |
| email | text | Email address |
| avatar | text | Avatar URL |
| status_online | boolean | Online status |
| last_seen | timestamptz | Last activity |

### `images`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | Owner reference |
| title | text | Image title |
| description | text | Optional description |
| image_url | text | Cloudinary URL |
| public_id | text | Cloudinary public ID |
| tag | text[] | Array of tags |
| likes | integer | Like count |
| visibility | text | 'public' or 'private' |
| download_count | integer | Download counter |

### `messages`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| sender_id | uuid | Sender reference |
| receiver_id | uuid | Receiver reference |
| message | text | Message content |
| image_url | text | Optional image |
| is_read | boolean | Read status |

### `likes`
| Column | Type | Description |
|--------|------|-------------|
| id | uuid | Primary key |
| user_id | uuid | User who liked |
| image_id | uuid | Image liked |

---

## 🌐 Deploy to Vercel

```bash
npm run build

# Install Vercel CLI
npm i -g vercel
vercel

# Add env vars in Vercel dashboard
```

Or connect your GitHub repo to Vercel for auto-deploy.

**Important:** Add all your `.env` variables to Vercel's Environment Variables settings.

---

## 🔒 Security

- Row Level Security (RLS) enabled on all tables
- Users can only edit/delete their own content
- Private images only visible to owner
- Messages only visible to sender/receiver
- File upload validation (type + size)

---

## 🎨 Design System

- **Theme**: Neon Glassmorphism (dark by default)
- **Colors**: Neon Blue `#00D4FF`, Purple `#A855F7`, Pink `#FF006E`, Green `#00FF88`
- **Font**: Clash Display (headings) + DM Sans (body)
- **Glass effect**: `backdrop-blur` + semi-transparent backgrounds

---

## 📝 License

MIT — Free to use and modify.
