# 笼中橘猫的博客

静态托管 + Supabase 动态后端：HTML + CSS + JS，**无构建步骤**，部署在 GitHub Pages，文章/评论/点赞存 Supabase：
**https://ys12ut.github.io/blog/**（仓库 `ys12ut/blog`）

## 视觉风格

暗色棱镜极简：纯黑底（#0a0a0a）、白色思源宋体大标题、大量留白，唯一色彩是一道彩虹光谱细线（首页 SVG 棱镜：白光射入、光谱散出，缓慢呼吸）。文章列表为展签式一行行标题+日期，hover 时光谱线扫过。浅色模式为暖白纸面版同语言。

## 功能一览

- 首页文章列表 + 站内搜索 + 标签筛选；独立的标签页 `tags.html`、归档页 `archive.html`、搜索页 `search.html`
- RSS `feed.xml`、站点地图 `sitemap.xml`、`robots.txt`、SEO / Open Graph 标签
- 访问统计：不蒜子（总访问量 / 访客数，页脚显示；文章页另有单页阅读量）
- 深色 / 浅色主题切换（右上角按钮，localStorage 保存）、阅读进度条、代码高亮（highlight.js CDN）
- **动态后端（Supabase）**：首页/标签/归档/搜索优先读数据库文章（失败回退静态 `posts.js`）；`post.html?slug=` 动态文章页带评论 + 点赞；`editor.html` 登录后可直接发布/编辑/删除自己的文章
- 评论/点赞：动态与静态文章页统一走 Supabase；访客免登录，填昵称即可评论，点赞按浏览器去重
- 写文章：`editor.html` 仅博主登录后可见编辑/发布（单用户博客，无访客账号）；Decap CMS 后台 `admin/` 为备选（需 OAuth 代理，见下）

## 目录结构

```
blog/
├── index.html              # 首页
├── tags.html / archive.html / search.html
├── editor.html             # 博主专属编辑器（登录后直发数据库）
├── post.html               # 动态文章页 post.html?slug=（评论+点赞）
├── supabase/schema.sql     # 建表 + RLS 策略（SQL Editor 运行一次）
├── admin/                  # Decap CMS 后台（index.html + config.yml）
├── _posts/                 # 文章 Markdown 源文件（唯一数据源）
│   └── blog-opening.md
├── posts/                  # 同步生成的文章 HTML 页（勿手改）
├── assets/
│   ├── style.css / main.js / supabase.js  # supabase.js 为后端配置与数据层
│   └── posts.js            # 同步生成的文章数据（勿手改）
├── scripts/sync-posts.mjs  # _posts/*.md → posts/*.html + posts.js + feed.xml + sitemap.xml
├── feed.xml / sitemap.xml / robots.txt
└── README.md
```

## 本地预览

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## Supabase 动态后端

- 项目：`https://mbzckfqoyyjvxfrarmge.supabase.co`（配置在 `assets/supabase.js`，anon key 为公开前端 key，靠 RLS 保护）
- **首次使用必做**：Supabase Dashboard → SQL Editor → 粘贴运行 `supabase/schema.sql`（建 `posts/comments/likes` 表 + RLS + 种入开张文章）。表未建时站点自动回退纯静态，不报错。
- Auth（单用户）：全站只有一个博主账号，在 Dashboard → Authentication → Users 手动创建，并关闭 Email provider 的「Allow new users to sign up」；前端只有博主登录入口（`editor.html` 顶部），访客无需任何账号。Site URL 建议设为 `https://ys12ut.github.io/blog/`。
- 权限：已发布文章所有人可读；仅博主可增删改文章、可删任何评论；访客填昵称免登录评论（昵称/正文限长）；点赞按浏览器 visitor_id 去重，可取消。

## 如何加一篇文章（四种方式）

### 方式零：登录直发（推荐）
打开 `editor.html` → 博主邮箱+密码登录 → 写完点「🚀 发布到数据库」，首页立刻可见；「我的文章」里可编辑/删除。未登录时编辑器只显示登录框。


### 方式一：编辑器下载文件（博主登录后）

1. 打开线上或本地的 `editor.html`，填标题 / slug / 日期 / 标签 / 摘要，正文写 Markdown，右侧实时预览（草稿自动存浏览器）。
2. 点「下载 .md」，把文件放进仓库 `_posts/` 目录。
3. 在博客根目录运行同步脚本，再 push：

```bash
node scripts/sync-posts.mjs
git add -A && git commit -m "new post" && git push
```

同步脚本会生成 `posts/<slug>.html` 并更新 `assets/posts.js`、`feed.xml`、`sitemap.xml`。push 后 GitHub Pages 自动更新。

> 不想跑脚本也可以：编辑器里点「下载文章 HTML」放进 `posts/`，再点「生成 posts.js 条目」复制粘贴进 `assets/posts.js` 数组。缺点是 RSS / sitemap 不会自动更新。

### 方式二：直接写 Markdown

在 `_posts/` 新建 `你的slug.md`，文件头写 frontmatter（参考 `_posts/blog-opening.md`），然后运行上面的同步脚本并 push。

### 方式三：Decap CMS 后台 `admin/`

后台已配置好（backend: github，repo `ys12ut/blog`，branch `main`，文章集合指向 `_posts/`）。
但要注意登录限制：

- **GitHub Pages 没有自带的 OAuth 服务**，Decap 的 GitHub 后端需要一个 OAuth 代理来完成登录。常见免费做法：用 Cloudflare Workers 部署一个开源的 decap OAuth 代理（如 `decap-cms-oauth` / `netlify-cms-github-oauth-provider` 的 Worker 版），在 GitHub 建 OAuth App，把代理地址填到 `admin/config.yml` 的 `base_url` / `auth_endpoint`（文件里已留注释位置）。
- `git-gateway` 后端是 Netlify 专属，GitHub Pages 上用不了；除非把站点同时部署到 Netlify（免费）并开启 Identity + Git Gateway，那样可免自建代理。
- 本地调试：取消 `config.yml` 里 `local_backend: true` 的注释，本地运行 `npx decap-server` 后打开 `admin/` 即可免登录编辑本地文件。
- **替代方案（推荐日常用）**：上面的 `editor.html` 本地编辑器，零配置、零登录，生成 .md 后同步 push 即可。

注意：Decap 在线发布只会把 .md 提交到 `_posts/`，**不会**自动生成文章 HTML / RSS。发布后仍需本地（或用 GitHub Actions）运行 `node scripts/sync-posts.mjs` 再 push 一次。

## 评论与点赞

动态页 `post.html` 与静态文章页共用 `BlogDB.mountEngagement(slug)`：访客填昵称即可评论（存 `comments` 表，`author_id` 为空），博主登录后评论带「博主」徽标且可删任何评论；点赞存 `likes` 表。需在 SQL Editor 运行最新 `supabase/schema.sql` 中的 comments 策略。

## 部署

已部署在 GitHub Pages（仓库 Settings → Pages → Deploy from a branch → `main` / root）。
以后每次 push 到 `main` 自动更新，网址 https://ys12ut.github.io/blog/ 。

也可以部署到 Cloudflare Pages：连 GitHub 仓库，Framework preset 选 `None`、Build command 留空、输出目录 `/`。
注意换域名后需同步改 `scripts/sync-posts.mjs` 里的 `BASE` 以及各页 canonical / OG 链接。

## 自定义

- 改配色：`assets/style.css` 顶部 `:root` 的 `--orange` / `--cyan` 等变量（浅色主题在 `html[data-theme="light"]`）。
- 改打字机文案：`assets/main.js` 打字机部分的 `lines` 数组。
- 改关于我：`index.html` 里 `id="about"` 的区块。

## 视觉与交互（2026-12-13 重构）

- 首页整屏首屏：`assets/prism.webp`（棱镜光束图，已裁掉图中文字）作视觉中心，指针/触摸微动视差，巨大衬线标题压在光束下；角落导航只有「文章 / 搜索」，写文章与博主入口收在右下角小字。
- 文章区编号展签（01/02…），标签筛选合并在文章区顶部；点赞/评论数为 0 不显示；页脚一行。
- 编辑器极简：登录后只有标题 + 标签（可选一行）+ 正文 + 发布，slug 与摘要自动生成。
- 彩虹母题只出现首屏光束与 hover 扫过两处；`prefers-reduced-motion` 时静止。
