-- =============================================
-- PIXORA - Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- =============================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- =============================================
-- TABLES
-- =============================================

-- Users table (extends auth.users)
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  name text not null,
  email text not null,
  avatar text,
  status_online boolean default false,
  last_seen timestamptz default now(),
  created_at timestamptz default now()
);

-- Images table
create table public.images (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  title text not null,
  description text default '',
  image_url text not null,
  public_id text,
  tag text[] default '{}',
  likes integer default 0,
  visibility text default 'public' check (visibility in ('public', 'private')),
  download_count integer default 0,
  created_at timestamptz default now()
);

-- Messages table
create table public.messages (
  id uuid default uuid_generate_v4() primary key,
  sender_id uuid references public.users(id) on delete cascade not null,
  receiver_id uuid references public.users(id) on delete cascade not null,
  message text default '',
  image_url text,
  is_read boolean default false,
  created_at timestamptz default now()
);

-- Likes table
create table public.likes (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  image_id uuid references public.images(id) on delete cascade not null,
  created_at timestamptz default now(),
  unique(user_id, image_id)
);

-- =============================================
-- INDEXES
-- =============================================
create index idx_images_user_id on public.images(user_id);
create index idx_images_visibility on public.images(visibility);
create index idx_images_created_at on public.images(created_at desc);
create index idx_messages_sender on public.messages(sender_id);
create index idx_messages_receiver on public.messages(receiver_id);
create index idx_messages_created_at on public.messages(created_at);
create index idx_likes_image on public.likes(image_id);
create index idx_likes_user on public.likes(user_id);

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

alter table public.users enable row level security;
alter table public.images enable row level security;
alter table public.messages enable row level security;
alter table public.likes enable row level security;

-- Users RLS
create policy "Users are viewable by everyone" on public.users for select using (true);
create policy "Users can update own profile" on public.users for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.users for insert with check (auth.uid() = id);

-- Images RLS
create policy "Public images viewable by all" on public.images for select
  using (visibility = 'public' or auth.uid() = user_id);
create policy "Users can insert own images" on public.images for insert
  with check (auth.uid() = user_id);
create policy "Users can update own images" on public.images for update
  using (auth.uid() = user_id);
create policy "Users can delete own images" on public.images for delete
  using (auth.uid() = user_id);

-- Messages RLS
create policy "Users can view own messages" on public.messages for select
  using (auth.uid() = sender_id or auth.uid() = receiver_id);
create policy "Users can send messages" on public.messages for insert
  with check (auth.uid() = sender_id);
create policy "Users can delete own messages" on public.messages for delete
  using (auth.uid() = sender_id);
create policy "Receiver can mark messages as read" on public.messages for update
  using (auth.uid() = receiver_id);

-- Likes RLS
create policy "Likes viewable by all" on public.likes for select using (true);
create policy "Users can like" on public.likes for insert with check (auth.uid() = user_id);
create policy "Users can unlike" on public.likes for delete using (auth.uid() = user_id);

-- =============================================
-- FUNCTIONS & TRIGGERS
-- =============================================

-- Auto-create user profile on auth signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, name, email, avatar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    new.email,
    coalesce(new.raw_user_meta_data->>'avatar', 'https://api.dicebear.com/7.x/avataaars/svg?seed=' || new.email)
  )
  on conflict (id) do nothing;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Increment download count function
create or replace function public.increment_download(image_id uuid)
returns void as $$
  update public.images set download_count = download_count + 1 where id = image_id;
$$ language sql security definer;

-- =============================================
-- REALTIME
-- =============================================
-- Enable realtime on messages table
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.users;
