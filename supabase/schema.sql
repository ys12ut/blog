-- 笼中橘猫博客 · Supabase 建表 + RLS（单用户博客：仅博主一个账号）
-- 博主账号在 Dashboard → Authentication → Users 里手动创建；
-- 并在 Authentication → Providers → Email 关闭 "Allow new users to sign up"，防止他人开户。
-- 在 Supabase Dashboard → SQL Editor 里整段粘贴运行一次即可。

create table if not exists public.posts (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  content text not null default '',
  excerpt text not null default '',
  tags text[] not null default '{}',
  author_id uuid references auth.users (id) on delete set null,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id bigint generated always as identity primary key,
  post_slug text not null,
  author_id uuid references auth.users (id) on delete set null,
  author_name text not null default '',
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.likes (
  id bigint generated always as identity primary key,
  post_slug text not null,
  visitor_id text not null,
  created_at timestamptz not null default now(),
  unique (post_slug, visitor_id)
);

alter table public.posts enable row level security;
alter table public.comments enable row level security;
alter table public.likes enable row level security;

-- posts：所有人可读已发布；作者可读/增/改/删自己的（含草稿）
drop policy if exists "posts public read" on public.posts;
create policy "posts public read" on public.posts
  for select using (published = true or auth.uid() = author_id);
drop policy if exists "posts author insert" on public.posts;
create policy "posts author insert" on public.posts
  for insert to authenticated with check (auth.uid() = author_id);
drop policy if exists "posts author update" on public.posts;
create policy "posts author update" on public.posts
  for update to authenticated using (auth.uid() = author_id) with check (auth.uid() = author_id);
drop policy if exists "posts author delete" on public.posts;
create policy "posts author delete" on public.posts
  for delete to authenticated using (auth.uid() = author_id);

-- comments（单用户博客）：所有人可读；访客填昵称免登录评论（author_id 必须为空，
-- 昵称必填且限长，正文限长）；博主登录后评论 author_id=自己；博主可删任何评论
drop policy if exists "comments public read" on public.comments;
create policy "comments public read" on public.comments for select using (true);
drop policy if exists "comments auth insert" on public.comments;
drop policy if exists "comments guest insert" on public.comments;
create policy "comments guest insert" on public.comments
  for insert to anon, authenticated
  with check (
    (author_id is null or author_id = auth.uid())
    and char_length(trim(author_name)) between 1 and 30
    and char_length(trim(content)) between 1 and 2000
  );
drop policy if exists "comments author delete" on public.comments;
drop policy if exists "comments admin delete" on public.comments;
create policy "comments admin delete" on public.comments
  for delete to authenticated using (true);

-- likes：所有人可读/点赞/取消（visitor_id 为浏览器随机 ID，唯一约束防重复）
drop policy if exists "likes public read" on public.likes;
create policy "likes public read" on public.likes for select using (true);
drop policy if exists "likes public insert" on public.likes;
create policy "likes public insert" on public.likes for insert with check (true);
drop policy if exists "likes public delete" on public.likes;
create policy "likes public delete" on public.likes for delete using (true);

-- 可选：把开张文章也种进数据库（author_id 为空，之后可在 Table Editor 改）
insert into public.posts (slug, title, excerpt, tags, content, published)
values (
  'blog-opening', '博客开张',
  '笼中橘猫的个人博客开张了。写代码，听唱片。',
  array['随笔','博客'],
  E'大家好，我是笼中橘猫，一名开发者。今天，这个小博客正式开张了。\n\n一直想有个自己的角落，不用追热点，不用讨好算法，想写什么就写什么。于是有了这里。\n\n### 这里会写什么\n\n技术笔记、现代艺术、前卫与经典摇滚。白天写代码，晚上放一张老唱片，从 Led Zeppelin 听到 Pink Floyd。\n\n更新不会太勤，但每篇都会认真写。欢迎常来坐坐。\n\n—— 笼中橘猫，写于开张日 🐱',
  true
) on conflict (slug) do nothing;
