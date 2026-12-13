// 把 _posts/*.md 同步生成：posts/<slug>.html、assets/posts.js、feed.xml、sitemap.xml
// 用法：node scripts/sync-posts.mjs   （在博客根目录运行，零依赖）
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "https://ys12ut.github.io/blog/";
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function parseFrontmatter(src) {
  const m = src.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: src };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    let v = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (k === "tags") v = v.replace(/^\[|\]$/g, "").split(",").map((t) => t.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    meta[k] = v;
  }
  return { meta, body: m[2] };
}

// 极简 Markdown → HTML（标题/段落/引用/列表/代码块/行内代码/加粗/链接/图片）
function mdToHtml(md) {
  const lines = md.split("\n");
  let html = "", inCode = false, codeLang = "", list = null;
  const inline = (t) => esc(t)
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2">')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  const closeList = () => { if (list) { html += `</${list}>\n`; list = null; } };
  for (const line of lines) {
    if (line.startsWith("```")) {
      if (inCode) { html += "</code></pre>\n"; inCode = false; }
      else { closeList(); codeLang = line.slice(3).trim(); html += `<pre><code class="language-${esc(codeLang)}">`; inCode = true; }
      continue;
    }
    if (inCode) { html += esc(line) + "\n"; continue; }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { closeList(); const n = Math.min(h[1].length + 1, 4); html += `<h${n}>${inline(h[2])}</h${n}>\n`; continue; }
    if (line.startsWith("> ")) { closeList(); html += `<blockquote>${inline(line.slice(2))}</blockquote>\n`; continue; }
    const li = line.match(/^\s*[-*]\s+(.*)/), oli = line.match(/^\s*\d+\.\s+(.*)/);
    if (li || oli) {
      const kind = li ? "ul" : "ol";
      if (list !== kind) { closeList(); html += `<${kind}>\n`; list = kind; }
      html += `<li>${inline((li || oli)[1])}</li>\n`; continue;
    }
    closeList();
    if (line.trim()) html += `<p>${inline(line.trim())}</p>\n`;
  }
  closeList();
  if (inCode) html += "</code></pre>\n";
  return html;
}

function postPage(p, bodyHtml) {
  const tagLinks = p.tags.map((t) => `<a class="tag" href="../tags.html?tag=${encodeURIComponent(t)}">#${esc(t)}</a>`).join(" ");
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)} · 笼中橘猫的博客</title>
<meta name="description" content="${esc(p.excerpt)}">
<meta name="author" content="笼中橘猫">
<link rel="canonical" href="${BASE}posts/${p.slug}.html">
<meta property="og:type" content="article">
<meta property="og:site_name" content="笼中橘猫的博客">
<meta property="og:title" content="${esc(p.title)} · 笼中橘猫的博客">
<meta property="og:description" content="${esc(p.excerpt)}">
<meta property="og:url" content="${BASE}posts/${p.slug}.html">
<meta property="article:published_time" content="${p.date}">
<meta name="twitter:card" content="summary">
<link rel="alternate" type="application/rss+xml" title="笼中橘猫的博客 RSS" href="${BASE}feed.xml">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🐱</text></svg>">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@300;400;500&family=Noto+Serif+SC:wght@600;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../assets/style.css">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">
<script>try{var t=localStorage.getItem("blog-theme");if(t)document.documentElement.setAttribute("data-theme",t)}catch(e){}</script>
</head>
<body>
<div class="wrap">
  <header class="page-head" style="padding-bottom:0"><nav class="main">
    <a href="../index.html">首页</a><a href="../tags.html">标签</a><a href="../archive.html">归档</a><a href="../search.html">搜索</a><a href="../editor.html">写文章</a><a href="../feed.xml">RSS</a>
  </nav></header>
  <article class="post" style="padding-top:36px">
    <div class="meta">${p.date} · ${tagLinks} · 阅读 <b id="busuanzi_value_page_pv">…</b></div>
    <h1>${esc(p.title)}</h1>
    <div class="body">
${bodyHtml}    </div>
    <div class="like-row">
      <button class="btn like-btn" id="like-btn" disabled>♡ 点赞 <b id="like-count">…</b></button>
      <span class="like-tip" id="like-tip"></span>
    </div>
    <a class="back-link" href="../index.html">← 返回首页</a>
    <section class="comments">
      <h2>评论 <span id="comment-count"></span></h2>
      <div id="comment-list"><div class="empty-tip">加载评论…</div></div>
      <div id="comment-box" style="margin-top:20px"></div>
    </section>
  </article>
  <footer class="site">
    <p>© <span id="year"></span> 笼中橘猫 · Powered by HTML / CSS / JS · Deployed on GitHub Pages</p>
    <p class="stats">总访问量 <b id="busuanzi_value_site_pv">…</b> · 访客数 <b id="busuanzi_value_site_uv">…</b></p>
  </footer>
</div>
<script>document.getElementById("year").textContent=new Date().getFullYear();</script>
<script async src="//busuanzi.ibruce.info/busuanzi/2.3/busuanzi.pure.mini.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
<script>if(window.hljs)hljs.highlightAll();</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="../assets/supabase.js"></script>
<script src="../assets/main.js"></script>
<script>BlogDB.mountEngagement(${JSON.stringify(p.slug)});</script>
</body>
</html>
`;
}

mkdirSync(join(ROOT, "posts"), { recursive: true });
const files = readdirSync(join(ROOT, "_posts")).filter((f) => f.endsWith(".md"));
const posts = [];
for (const f of files) {
  const slug = f.replace(/\.md$/, "");
  const { meta, body } = parseFrontmatter(readFileSync(join(ROOT, "_posts", f), "utf8"));
  const p = {
    slug,
    title: meta.title || slug,
    date: String(meta.date || "2026-01-01").slice(0, 10),
    tags: Array.isArray(meta.tags) ? meta.tags : [],
    excerpt: meta.excerpt || "",
    url: `posts/${slug}.html`,
  };
  writeFileSync(join(ROOT, "posts", `${slug}.html`), postPage(p, mdToHtml(body)));
  posts.push(p);
}
posts.sort((a, b) => b.date.localeCompare(a.date));

writeFileSync(join(ROOT, "assets/posts.js"),
  "// 由 scripts/sync-posts.mjs 从 _posts/*.md 自动生成，请勿手改（改 _posts 里的 Markdown 后重新运行同步）。\nwindow.POSTS = " +
  JSON.stringify(posts, null, 2) + ";\n");

const rssItems = posts.map((p) => `<item>
<title>${esc(p.title)}</title>
<link>${BASE}${p.url}</link>
<guid isPermaLink="true">${BASE}${p.url}</guid>
<pubDate>${new Date(p.date + "T00:00:00+08:00").toUTCString()}</pubDate>
<description>${esc(p.excerpt)}</description>
${p.tags.map((t) => `<category>${esc(t)}</category>`).join("")}
</item>`).join("\n");
writeFileSync(join(ROOT, "feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>笼中橘猫的博客</title>
<link>${BASE}</link>
<description>写代码，也听经典摇滚。开发者笼中橘猫的个人博客。</description>
<language>zh-CN</language>
<atom:link href="${BASE}feed.xml" rel="self" type="application/rss+xml"/>
${rssItems}
</channel>
</rss>
`);

const urls = ["", "tags.html", "archive.html", "search.html"].map((u) =>
  `<url><loc>${BASE}${u}</loc><changefreq>weekly</changefreq><priority>${u ? "0.6" : "1.0"}</priority></url>`)
  .concat(posts.map((p) => `<url><loc>${BASE}${p.url}</loc><lastmod>${p.date}</lastmod><changefreq>monthly</changefreq><priority>0.8</priority></url>`));
writeFileSync(join(ROOT, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("\n")}
</urlset>
`);

console.log(`synced ${posts.length} post(s): ${posts.map((p) => p.slug).join(", ")}`);
