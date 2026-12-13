# 笼中橘猫的博客

纯静态个人博客：HTML + CSS + JS，**无构建步骤**，可直接部署到 Cloudflare Pages（免费）。

## 目录结构

```
blog/
├── index.html              # 首页：标题、文章列表、关于我
├── posts/
│   └── blog-opening.html   # 文章页：《博客开张》
├── assets/
│   ├── style.css           # 全部样式（赛博终端/霓虹摇滚风）
│   ├── main.js             # 粒子代码雨、打字机、声波均衡器、文章列表渲染
│   └── posts.js            # 文章数据数组（加文章改这里）
└── README.md
```

## 本地预览

直接双击 `index.html` 就能看；或在目录里起个静态服务器：

```bash
python3 -m http.server 8000
# 打开 http://localhost:8000
```

## 如何加一篇文章

1. 复制 `posts/blog-opening.html` 为 `posts/你的文章slug.html`，改标题、日期和正文。
   - 注意：文章页在 `posts/` 子目录里，引用资源要用 `../assets/style.css`、`../assets/main.js`（复制的模板已经是这样，不要改）。
2. 打开 `assets/posts.js`，在 `window.POSTS` 数组里加一项：

```js
{
  slug: "my-second-post",          // 英文短名，和文件名一致
  title: "第二篇文章标题",
  date: "2026-12-20",              // YYYY-MM-DD，首页按日期倒序
  tags: ["技术", "摇滚"],
  excerpt: "一句话摘要，显示在首页卡片上。",
  url: "posts/my-second-post.html"
}
```

3. 保存，刷新首页即可看到新卡片。部署后 push 到 GitHub 会自动更新。

## 部署到 Cloudflare Pages（免费）

### 方式一：连 GitHub 自动部署（推荐）

1. 把本目录推到一个 GitHub 仓库（仓库根目录就是本目录，含 `index.html`）。
2. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**。
3. 授权并选择该仓库。
4. 构建设置全部留空：
   - Framework preset：`None`
   - Build command：**留空**（无构建步骤）
   - Build output directory：`/`（根目录）
5. 点 **Save and Deploy**，等一分钟左右，得到 `https://<项目名>.pages.dev` 网址。
6. 以后每次 push 到 GitHub，Cloudflare 会自动重新部署。

### 方式二：直接上传

1. Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Upload assets**。
2. 把本目录的全部文件拖进去上传，部署即可。
3. 缺点：每次更新都要重新上传，不如连 GitHub 省事。

### 绑定自己的域名（可选）

项目页 → **Custom domains** → 添加域名，按提示在域名 DNS 里加一条 CNAME 记录即可。域名本身需另行购买，`*.pages.dev` 免费子域名足够先用。

## 自定义

- 改配色：`assets/style.css` 顶部 `:root` 里的 `--orange` / `--cyan` 等变量。
- 改打字机文案：`assets/main.js` 里打字机部分的 `lines` 数组。
- 改关于我：`index.html` 里 `id="about"` 的区块。
