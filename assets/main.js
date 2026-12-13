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
    return '<article class="post-row reveal visible" data-search="' + escHtml(hay) + '" data-tags="' + escHtml((p.tags || []).join(",")) + '">' +
      '<div class="meta">' + escHtml(p.date) + (p.dynamic ? ' · <span class="dyn-badge">DB</span>' : "") + "</div>" +
      '<h3><a href="' + base + p.url + '">' + escHtml(p.title) + "</a></h3>" +
      "<p>" + escHtml(p.excerpt || "") + "</p>" +
      '<div class="tags">' + tags + "</div>" +
      '<div class="card-stats">喜欢 <b data-like-count="' + escHtml(p.slug) + '">…</b> · 评论 <b data-comment-count="' + escHtml(p.slug) + '">…</b></div>' +      "</article>";
  }).join("") || '<div class="empty-tip">还没有文章</div>';
  if (window.__blogApplyFilter) window.__blogApplyFilter();
  fillCounts();
});
function fillCounts() {
  if (!window.BlogDB || !BlogDB.loadCounts) return;
  BlogDB.loadCounts().then(function (counts) {
    document.querySelectorAll("[data-like-count]").forEach(function (el) {
      var c = counts[el.getAttribute("data-like-count")]; el.textContent = c ? c.likes : 0;
    });
    document.querySelectorAll("[data-comment-count]").forEach(function (el) {
      var c = counts[el.getAttribute("data-comment-count")]; el.textContent = c ? c.comments : 0;
    });
  });
}

// ===== 滚动入场 =====
(function () {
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
    grid.querySelectorAll(".post-row").forEach(function (card) {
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
  fillCounts();
});

