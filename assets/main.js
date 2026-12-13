// ===== 文章数据：优先 Supabase，失败回退静态 posts.js =====
window.BLOG_POSTS_READY = (window.BlogDB ? BlogDB.loadPosts() : Promise.resolve(window.POSTS || []))
  .catch(function () { return window.POSTS || []; });
function escHtml(s){return window.BlogDB?BlogDB.esc(s):String(s==null?"":s);}

// ===== 滚动叙事入场 =====
var revealIO = ("IntersectionObserver" in window) ? new IntersectionObserver(function (entries) {
  entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("visible"); revealIO.unobserve(en.target); } });
}, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" }) : null;
function observeReveals(scope) {
  (scope || document).querySelectorAll(".reveal:not(.visible)").forEach(function (el) {
    if (revealIO) revealIO.observe(el); else el.classList.add("visible");
  });
}
observeReveals();

// ===== 文章列表：编号展签（首页/标签/搜索共用）=====
window.BLOG_POSTS_READY.then(function (all) {
  var grid = document.getElementById("post-grid");
  if (!grid) return;
  var base = document.body.getAttribute("data-base") || "";
  grid.innerHTML = all.map(function (p, i) {
    var tags = (p.tags || []).map(function (t) {
      return '<a class="tag" href="' + base + 'index.html?tag=' + encodeURIComponent(t) + '#posts">#' + escHtml(t) + "</a>";
    }).join("");
    var hay = (p.title + " " + (p.excerpt || "") + " " + (p.tags || []).join(" ")).toLowerCase();
    return '<article class="post-row reveal" data-search="' + escHtml(hay) + '" data-tags="' + escHtml((p.tags || []).join(",")) + '">' +
      '<div class="post-no">' + String(i + 1).padStart(2, "0") + "</div>" +
      "<div>" +
        '<div class="meta">' + escHtml(p.date) + "</div>" +
        '<h3><a href="' + base + p.url + '">' + escHtml(p.title) + "</a></h3>" +
        (p.excerpt ? "<p>" + escHtml(p.excerpt) + "</p>" : "") +
        '<div class="post-foot"><div class="tags">' + tags + "</div>" +
        '<div class="card-stats" data-stats="' + escHtml(p.slug) + '"></div></div>' +
      "</div></article>";
  }).join("") || '<div class="empty-tip">还没有文章</div>';
  observeReveals(grid);
  if (window.__blogApplyFilter) window.__blogApplyFilter();
  fillCounts();
});
// 点赞/评论数为 0 不显示，避免空数据噪音
function fillCounts() {
  if (!window.BlogDB || !BlogDB.loadCounts) return;
  BlogDB.loadCounts().then(function (counts) {
    document.querySelectorAll("[data-stats]").forEach(function (el) {
      var c = counts[el.getAttribute("data-stats")] || { likes: 0, comments: 0 };
      var parts = [];
      if (c.likes > 0) parts.push("喜欢 " + c.likes);
      if (c.comments > 0) parts.push("评论 " + c.comments);
      el.textContent = parts.join(" · ");
    });
  });
}

// ===== 筛选：标签 chips（全部 + 各标签），与搜索框即时过滤共用 =====
window.BLOG_POSTS_READY.then(function (all) {
  var cloud = document.getElementById("tag-cloud");
  if (!cloud) return;
  var counts = {};
  all.forEach(function (p) { (p.tags || []).forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
  var tags = Object.keys(counts).sort();
  if (!tags.length) { cloud.innerHTML = ""; return; }
  cloud.innerHTML = '<a class="tag-chip" href="#" data-tag="">全部</a>' + tags.map(function (t) {
    return '<a class="tag-chip" href="#" data-tag="' + escHtml(t) + '">' + escHtml(t) + "</a>";
  }).join("");
  if (window.__blogBindTagChips) window.__blogBindTagChips();
  if (window.__blogApplyFilter) window.__blogApplyFilter();
});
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
    grid.querySelectorAll(".post-row").forEach(function (card) {
      var okQ = !q || (card.getAttribute("data-search") || "").indexOf(q) > -1;
      var okT = !activeTag || (card.getAttribute("data-tags") || "").split(",").indexOf(activeTag) > -1;
      card.style.display = okQ && okT ? "" : "none";
      if (okQ && okT) { visible++; card.classList.add("visible"); }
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
        history.replaceState(null, "", activeTag ? "?tag=" + encodeURIComponent(activeTag) + "#posts" : location.pathname + "#posts");
        apply();
      });
    });
  };
  window.__blogBindTagChips();
  apply();
})();

// ===== 归档（按年，编号展签）=====
window.BLOG_POSTS_READY.then(function (all) {
  var box = document.getElementById("archive-box");
  if (!box) return;
  var html = "", year = "", n = 0;
  all.forEach(function (p) {
    var y = (p.date || "").slice(0, 4);
    if (y !== year) { if (year) html += "</ul>"; year = y; html += '<div class="archive-year">' + escHtml(y) + '</div><ul class="archive-list">'; }
    n++;
    var tags = (p.tags || []).map(function (t) { return '<a class="tag" href="index.html?tag=' + encodeURIComponent(t) + '#posts">#' + escHtml(t) + "</a>"; }).join("");
    html += '<li class="reveal"><span class="post-no">' + String(n).padStart(2, "0") + "</span><time>" +
      escHtml((p.date || "").slice(5)) + '</time><a href="' + p.url + '">' + escHtml(p.title) +
      '</a><span class="tags">' + tags + "</span></li>";
  });
  if (year) html += "</ul>";
  box.innerHTML = html || '<div class="empty-tip">还没有文章</div>';
  observeReveals(box);
});

// ===== 首屏：指针微动（入射光束/光谱扇面随之偏移）=====
(function () {
  var hero = document.getElementById("hero");
  if (!hero) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var img = document.getElementById("hero-img");
  var glow = document.getElementById("hero-glow");
  var inner = document.getElementById("hero-inner");
  var tx = 0, ty = 0, cx = 0, cy = 0, raf = null;
  function tick() {
    cx += (tx - cx) * 0.055; cy += (ty - cy) * 0.055;
    if (img) img.style.transform = "translateX(calc(-50% + " + (cx * -22).toFixed(1) + "px)) translateY(" + (cy * -12).toFixed(1) + "px) scale(1.04) rotate(" + (cx * 0.55).toFixed(2) + "deg)";
    if (glow) { glow.style.transform = "rotate(" + (6 + cx * 4).toFixed(2) + "deg) translate(" + (cx * 46).toFixed(1) + "px," + (cy * 22).toFixed(1) + "px)"; glow.style.opacity = String(0.75 + Math.abs(cx) * 0.45); }
    if (inner) inner.style.transform = "translate(" + (cx * 10).toFixed(1) + "px," + (cy * 7).toFixed(1) + "px)";
    if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(tick);
    else raf = null;
  }
  function move(clientX, clientY) {
    tx = (clientX / window.innerWidth - 0.5) * 2;
    ty = (clientY / window.innerHeight - 0.5) * 2;
    if (!raf) raf = requestAnimationFrame(tick);
  }
  hero.addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); }, { passive: true });
  hero.addEventListener("touchmove", function (e) { if (e.touches[0]) move(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  // 滚动时首屏内容缓缓沉降淡出
  window.addEventListener("scroll", function () {
    var y = window.scrollY, h = hero.offsetHeight;
    if (y < h) { hero.style.opacity = String(1 - (y / h) * 0.55); }
  }, { passive: true });
})();

// ===== 主题切换 =====
(function () {
  var saved = null;
  try { saved = localStorage.getItem("blog-theme"); } catch (e) {}
  if (saved) document.documentElement.setAttribute("data-theme", saved);
  var btn = document.createElement("button");
  btn.id = "theme-toggle";
  btn.title = "切换深色/浅色";
  btn.setAttribute("aria-label", "切换深色/浅色");
  function icon() { btn.textContent = document.documentElement.getAttribute("data-theme") === "light" ? "☾" : "○"; }
  icon();
  btn.addEventListener("click", function () {
    var next = document.documentElement.getAttribute("data-theme") === "light" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    try { localStorage.setItem("blog-theme", next); } catch (e) {}
    icon();
  });
  document.body.appendChild(btn);
})();

// ===== 阅读进度（文章页）=====
(function () {
  if (!document.querySelector("article.post")) return;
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
