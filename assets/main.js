// ===== 粒子星空连线 + 代码雨背景 =====
(function () {
  var canvas = document.getElementById("bg-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W, H, particles = [], drops = [];
  var GLYPHS = "01<>/{}[]#$%&*+=;:.";
  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
    var n = Math.min(90, Math.floor(W * H / 16000));
    particles = [];
    for (var i = 0; i < n; i++) particles.push({
      x: Math.random() * W, y: Math.random() * H,
      vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
      r: Math.random() * 1.8 + .6, orange: Math.random() < .35
    });
    var cols = Math.floor(W / 26);
    drops = [];
    for (var j = 0; j < cols; j++) drops.push({ x: j * 26 + 8, y: Math.random() * H, s: .6 + Math.random() * 1.6 });
  }
  function frame() {
    ctx.clearRect(0, 0, W, H);
    // 代码雨（低透明度）
    ctx.font = "13px ui-monospace, Menlo, Consolas, monospace";
    for (var d = 0; d < drops.length; d++) {
      var drop = drops[d];
      ctx.fillStyle = "rgba(0,229,255,0.16)";
      ctx.fillText(GLYPHS[Math.floor(Math.random() * GLYPHS.length)], drop.x, drop.y);
      drop.y += drop.s * 2.2;
      if (drop.y > H + 20) { drop.y = -20; drop.s = .6 + Math.random() * 1.6; }
    }
    // 粒子 + 连线
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W) p.vx *= -1;
      if (p.y < 0 || p.y > H) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.orange ? "rgba(255,140,40,.9)" : "rgba(0,229,255,.85)";
      ctx.shadowBlur = 8;
      ctx.shadowColor = p.orange ? "#ff7a1a" : "#00e5ff";
      ctx.fill();
      ctx.shadowBlur = 0;
      for (var j = i + 1; j < particles.length; j++) {
        var q = particles[j], dx = p.x - q.x, dy = p.y - q.y, dist = dx * dx + dy * dy;
        if (dist < 130 * 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = "rgba(0,229,255," + (0.14 * (1 - dist / 16900)) + ")";
          ctx.stroke();
        }
      }
    }
    if (!document.hidden) requestAnimationFrame(frame);
    else setTimeout(function () { requestAnimationFrame(frame); }, 400);
  }
  resize();
  window.addEventListener("resize", resize);
  if (reduced) { frame(); } else { requestAnimationFrame(frame); }
})();

// ===== 打字机标题 =====
(function () {
  var el = document.querySelector(".typewriter .typed");
  if (!el) return;
  var lines = [
    "写代码，也听经典摇滚。",
    "console.log('hello, world');",
    "生活不止眼前的 bug，还有诗和远方。",
    "Stay hungry, stay foolish."
  ];
  var li = 0, ci = 0, deleting = false;
  function tick() {
    var line = lines[li];
    el.textContent = line.slice(0, ci);
    var delay = deleting ? 34 : 78;
    if (!deleting && ci === line.length) { delay = 2100; deleting = true; }
    else if (deleting && ci === 0) { deleting = false; li = (li + 1) % lines.length; delay = 420; }
    else ci += deleting ? -1 : 1;
    setTimeout(tick, delay);
  }
  tick();
})();

// ===== 声波均衡器生成 =====
(function () {
  var eq = document.querySelector(".equalizer");
  if (!eq) return;
  for (var i = 0; i < 28; i++) {
    var bar = document.createElement("span");
    bar.style.animationDuration = (0.55 + Math.random() * 0.9) + "s";
    bar.style.animationDelay = (Math.random() * 0.6) + "s";
    eq.appendChild(bar);
  }
})();

// ===== 文章数据：优先 Supabase，失败回退静态 posts.js =====
window.BLOG_POSTS_READY = (window.BlogDB ? BlogDB.loadPosts() : Promise.resolve(window.POSTS || []))
  .catch(function () { return window.POSTS || []; });
function escHtml(s){return window.BlogDB?BlogDB.esc(s):String(s==null?"":s);}

// ===== 首页/标签/搜索页文章列表渲染 =====
window.BLOG_POSTS_READY.then(function (all) {
  var grid = document.getElementById("post-grid");
  if (!grid) return;
  var base = document.body.getAttribute("data-base") || "";
  grid.innerHTML = all.map(function (p) {
    var tags = (p.tags || []).map(function (t) { return '<a class="tag" href="' + base + 'tags.html?tag=' + encodeURIComponent(t) + '">#' + escHtml(t) + "</a>"; }).join("");
    var hay = (p.title + " " + (p.excerpt||"") + " " + (p.tags || []).join(" ")).toLowerCase();
    return '<article class="card reveal visible" data-search="' + escHtml(hay) + '" data-tags="' + escHtml((p.tags || []).join(",")) + '">' +
      '<div class="meta">' + escHtml(p.date) + " · ~/posts/" + escHtml(p.slug) + (p.dynamic ? ' · <span class="dyn-badge">DB</span>' : "") + "</div>" +
      '<h3><a href="' + base + p.url + '">' + escHtml(p.title) + "</a></h3>" +
      "<p>" + escHtml(p.excerpt || "") + "</p>" +
      '<div class="tags">' + tags + "</div>" +
      '<a class="read-more" href="' + base + p.url + '">cat ' + escHtml(p.slug) + ".md →</a>" +
      "</article>";
  }).join("") || '<div class="empty-tip">还没有文章</div>';
  if (window.__blogApplyFilter) window.__blogApplyFilter();
});

// ===== 卡片聚光跟随 + 滚动入场 =====
(function () {
  document.querySelectorAll(".card").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", ((e.clientX - r.left) / r.width * 100) + "%");
      card.style.setProperty("--my", ((e.clientY - r.top) / r.height * 100) + "%");
    });
  });
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
})();

// ===== 主题切换（localStorage 保存）=====
(function () {
  var saved = null;
  try { saved = localStorage.getItem("blog-theme"); } catch (e) {}
  if (saved) document.documentElement.setAttribute("data-theme", saved);
  var btn = document.createElement("button");
  btn.id = "theme-toggle";
  btn.title = "切换深色/浅色主题";
  function icon() { btn.textContent = document.documentElement.getAttribute("data-theme") === "light" ? "🌙" : "☀️"; }
  icon();
  btn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("blog-theme", next); } catch (e) {}
    icon();
    if (window.__giscusSetTheme) window.__giscusSetTheme(next);
  });
  document.body.appendChild(btn);
})();

// ===== 阅读进度条 =====
(function () {
  var bar = document.createElement("div");
  bar.id = "reading-progress";
  document.body.appendChild(bar);
  function update() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
  }
  window.addEventListener("scroll", update, { passive: true });
  update();
})();

// ===== 标签云渲染 =====
window.BLOG_POSTS_READY.then(function (all) {
  var cloud = document.getElementById("tag-cloud");
  if (!cloud) return;
  var counts = {};
  all.forEach(function (p) { (p.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
  cloud.innerHTML = Object.keys(counts).sort().map(function (t) {
    return '<a class="tag-chip" href="#" data-tag="' + escHtml(t) + '">#' + escHtml(t) + ' <span class="count">' + counts[t] + "</span></a>";
  }).join("") || '<span class="empty-tip">还没有标签</span>';
  if (window.__blogBindTagChips) window.__blogBindTagChips();
  if (window.__blogApplyFilter) window.__blogApplyFilter();
});

// ===== 站内搜索 + 标签筛选（首页/标签页/搜索页共用）=====
(function () {
  var input = document.getElementById("search-input");
  var grid = document.getElementById("post-grid");
  var empty = document.getElementById("empty-tip");
  var params = new URLSearchParams(location.search);
  var activeTag = params.get("tag") || "";
  if (input && params.get("q")) input.value = params.get("q");
  function apply() {
    if (!grid) return;
    var q = input ? input.value.trim().toLowerCase() : "";
    var visible = 0;
    grid.querySelectorAll(".card").forEach(function (card) {
      var okQ = !q || (card.getAttribute("data-search") || "").indexOf(q) > -1;
      var okT = !activeTag || (card.getAttribute("data-tags") || "").split(",").indexOf(activeTag) > -1;
      card.style.display = okQ && okT ? "" : "none";
      if (okQ && okT) visible++;
    });
    if (empty) empty.style.display = visible ? "none" : "";
    document.querySelectorAll(".tag-chip").forEach(function (chip) {
      chip.classList.toggle("active", chip.getAttribute("data-tag") === activeTag);
    });
  }
  if (input) input.addEventListener("input", apply);
  window.__blogApplyFilter = apply;
  window.__blogBindTagChips = function () {
  document.querySelectorAll(".tag-chip").forEach(function (chip) {
    if (chip.__bound) return; chip.__bound = true;
    chip.addEventListener("click", function (e) {
      e.preventDefault();
      var t = chip.getAttribute("data-tag");
      activeTag = activeTag === t ? "" : t;
      history.replaceState(null, "", activeTag ? "?tag=" + encodeURIComponent(activeTag) : location.pathname);
      apply();
    });
  });
  };
  window.__blogBindTagChips();
  apply();
})();

// ===== 归档页渲染（按年分组）=====
window.BLOG_POSTS_READY.then(function (all) {
  var box = document.getElementById("archive-box");
  if (!box) return;
  var html = "", year = "";
  all.forEach(function (p) {
    var y = (p.date || "").slice(0, 4);
    if (y !== year) { if (year) html += "</ul>"; year = y; html += '<div class="archive-year">' + escHtml(y) + '</div><ul class="archive-list">'; }
    var tags = (p.tags || []).map(function (t) { return '<a class="tag" href="tags.html?tag=' + encodeURIComponent(t) + '">#' + escHtml(t) + "</a>"; }).join("");
    html += '<li><time>' + escHtml((p.date||"").slice(5)) + '</time><a href="' + p.url + '">' + escHtml(p.title) + '</a><span class="tags">' + tags + "</span></li>";
  });
  if (year) html += "</ul>";
  box.innerHTML = html || '<div class="empty-tip">还没有文章</div>';
});

// ===== Giscus 评论（占位配置，填好 ID 后自动启用）=====
(function () {
  var mount = document.getElementById("giscus-comments");
  if (!mount) return;
  var cfg = window.GISCUS_CONFIG || {};
  if (!cfg.repoId || cfg.repoId.indexOf("REPLACE") > -1 || !cfg.categoryId || cfg.categoryId.indexOf("REPLACE") > -1) {
    mount.innerHTML = '<div class="empty-tip">💬 评论系统待配置：按 README「Giscus 评论」一节填入 repo-id / category-id 后自动启用。</div>';
    return;
  }
  var theme = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark_dimmed";
  var s = document.createElement("script");
  s.src = "https://giscus.app/client.js";
  s.setAttribute("data-repo", cfg.repo || "ys12ut/blog");
  s.setAttribute("data-repo-id", cfg.repoId);
  s.setAttribute("data-category", cfg.category || "Announcements");
  s.setAttribute("data-category-id", cfg.categoryId);
  s.setAttribute("data-mapping", "pathname");
  s.setAttribute("data-strict", "0");
  s.setAttribute("data-reactions-enabled", "1");
  s.setAttribute("data-emit-metadata", "0");
  s.setAttribute("data-input-position", "top");
  s.setAttribute("data-theme", theme);
  s.setAttribute("data-lang", "zh-CN");
  s.crossOrigin = "anonymous";
  s.async = true;
  mount.appendChild(s);
  window.__giscusSetTheme = function (t) {
    var frame = document.querySelector("iframe.giscus-frame");
    if (frame) frame.contentWindow.postMessage({ giscus: { setConfig: { theme: t === "light" ? "light" : "dark_dimmed" } } }, "https://giscus.app");
  };
})();
