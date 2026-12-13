// ===== Supabase 动态后端（anon key 为公开前端 key，靠 RLS 策略保护数据）=====
window.SUPABASE_CONFIG = {
  url: "https://mbzckfqoyyjvxfrarmge.supabase.co",
  anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1iemNrZnFveXlqdnhmcmFybWdlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcxNDMxNzIsImV4cCI6MjExMjcxOTE3Mn0.5-Z04hkiZyCwtEbyrI8R6Dz8bDhD5wNcS8LH9lSfQag"
};
window.sb = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(window.SUPABASE_CONFIG.url, window.SUPABASE_CONFIG.anonKey)
  : null;

window.BlogDB = (function () {
  var base = /\/posts\//.test(location.pathname) ? "../" : "";
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function normalize(row) {
    return {
      id: row.id, slug: row.slug, title: row.title,
      date: (row.created_at || "").slice(0, 10),
      tags: row.tags || [], excerpt: row.excerpt || "",
      content: row.content || "", author_id: row.author_id,
      published: row.published, url: "post.html?slug=" + encodeURIComponent(row.slug),
      dynamic: true
    };
  }
  // 优先读数据库已发布文章，与静态 posts.js 合并（同 slug 以数据库为准）；
  // 数据库不可用/表未建时静默回退纯静态。
  async function loadPosts() {
    var statics = (window.POSTS || []).slice();
    if (!window.sb) return statics;
    try {
      var res = await window.sb.from("posts")
        .select("id,slug,title,excerpt,tags,author_id,published,created_at")
        .eq("published", true).order("created_at", { ascending: false });
      if (res.error || !res.data) return statics;
      var bySlug = {};
      statics.forEach(function (p) { bySlug[p.slug] = p; });
      res.data.forEach(function (r) { bySlug[r.slug] = normalize(r); });
      return Object.keys(bySlug).map(function (k) { return bySlug[k]; })
        .sort(function (a, b) { return b.date.localeCompare(a.date); });
    } catch (e) { return statics; }
  }
  async function currentUser() {
    if (!window.sb) return null;
    try {
      var res = await window.sb.auth.getUser();
      return (res.data && res.data.user) || null;
    } catch (e) { return null; }
  }
  function visitorId() {
    var id = null;
    try { id = localStorage.getItem("blog-visitor-id"); } catch (e) {}
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : "v-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
      try { localStorage.setItem("blog-visitor-id", id); } catch (e) {}
    }
    return id;
  }
  // 导航登录状态
  function renderNavAuth(user) {
    document.querySelectorAll("nav.main").forEach(function (nav) {
      var old = nav.querySelector(".nav-auth");
      if (old) old.remove();
      var a = document.createElement("a");
      a.className = "nav-auth";
      if (user) {
        a.href = base + "editor.html";
        a.textContent = "~/👤" + (user.email || "已登录").split("@")[0];
        a.title = user.email + "（点击去写文章/管理）";
      } else {
        a.href = base + "editor.html#auth";
        a.textContent = "~/博主登录";
      }
      nav.appendChild(a);
    });
    document.dispatchEvent(new CustomEvent("blog-auth", { detail: { user: user } }));
  }
  function initNavAuth() {
    if (!window.sb) { renderNavAuth(null); return; }
    currentUser().then(renderNavAuth);
    window.sb.auth.onAuthStateChange(function (_e, session) {
      renderNavAuth(session ? session.user : null);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initNavAuth);
  else initNavAuth();

  
  async function loadCounts() {
    var counts = {};
    if (!window.sb) return counts;
    try {
      var likes = await window.sb.from("likes").select("post_slug");
      var comments = await window.sb.from("comments").select("post_slug");
      (likes.data || []).forEach(function (r) { (counts[r.post_slug] = counts[r.post_slug] || {likes:0,comments:0}).likes++; });
      (comments.data || []).forEach(function (r) { (counts[r.post_slug] = counts[r.post_slug] || {likes:0,comments:0}).comments++; });
    } catch (e) {}
    return counts;
  }
  // 点赞+访客昵称评论（post.html 与静态文章页共用）；容器需含
  // #like-btn/#like-count/#like-tip 与 #comment-list/#comment-box/#comment-count
  function mountEngagement(slug) {
    var $ = function (id) { return document.getElementById(id); };
    if (!$("like-btn") && !$("comment-list")) return;
    var user = null, liked = false;
    currentUser().then(function (u) { user = u; renderBox(); loadComments(); });
    document.addEventListener("blog-auth", function (e) { user = e.detail.user; renderBox(); loadComments(); });
    async function loadLikes() {
      if (!window.sb || !$("like-btn")) return;
      var res = await window.sb.from("likes").select("visitor_id").eq("post_slug", slug);
      if (res.error) { if ($("like-tip")) $("like-tip").textContent = "点赞暂不可用"; return; }
      $("like-count").textContent = res.data.length;
      liked = res.data.some(function (r) { return r.visitor_id === visitorId(); });
      sync(); $("like-btn").disabled = false;
    }
    function sync() {
      var b = $("like-btn"); if (!b) return;
      b.classList.toggle("liked", liked);
      b.firstChild.textContent = liked ? "♥ 已点赞 " : "♡ 点赞 ";
    }
    if ($("like-btn")) $("like-btn").addEventListener("click", async function () {
      if (!window.sb) return;
      var b = $("like-btn"); b.disabled = true;
      var res = liked
        ? await window.sb.from("likes").delete().eq("post_slug", slug).eq("visitor_id", visitorId())
        : await window.sb.from("likes").insert({ post_slug: slug, visitor_id: visitorId() });
      b.disabled = false;
      if (res.error) { if ($("like-tip")) $("like-tip").textContent = "操作失败：" + res.error.message; return; }
      liked = !liked;
      $("like-count").textContent = Math.max(0, parseInt($("like-count").textContent || "0", 10) + (liked ? 1 : -1));
      sync();
    });
    async function loadComments() {
      var box = $("comment-list"); if (!box) return;
      if (!window.sb) { box.innerHTML = '<div class="empty-tip">评论服务不可用</div>'; return; }
      var res = await window.sb.from("comments").select("*").eq("post_slug", slug).order("created_at", { ascending: true });
      if (res.error) { box.innerHTML = '<div class="empty-tip">评论暂不可用</div>'; return; }
      if ($("comment-count")) $("comment-count").textContent = "(" + res.data.length + ")";
      box.innerHTML = res.data.length ? res.data.map(function (c) {
        var mine = user && (c.author_id === user.id || !c.author_id); // 单用户：博主登录后可删任何评论
        return '<div class="comment"><div class="comment-head"><b>' + esc(c.author_name || "访客") + "</b>" +
          (c.author_id ? ' <span class="dyn-badge">博主</span>' : "") +
          "<time>" + esc((c.created_at || "").slice(0, 16).replace("T", " ")) + "</time>" +
          (mine ? '<button class="comment-del" data-id="' + c.id + '">删除</button>' : "") +
          '</div><div class="comment-body">' + esc(c.content) + "</div></div>";
      }).join("") : '<div class="empty-tip">还没有评论，来抢沙发 🐱</div>';
      box.querySelectorAll(".comment-del").forEach(function (b) {
        b.addEventListener("click", async function () {
          if (!confirm("删除这条评论？")) return;
          var r = await window.sb.from("comments").delete().eq("id", b.getAttribute("data-id"));
          if (!r.error) loadComments();
        });
      });
    }
    function renderBox() {
      var box = $("comment-box"); if (!box) return;
      var savedName = ""; try { savedName = localStorage.getItem("blog-comment-name") || ""; } catch (e) {}
      box.innerHTML =
        (user
          ? '<div class="field"><label>以博主身份发表评论</label></div>'
          : '<div class="field"><label>昵称（访客免登录，填个昵称就能评论）</label>' +
            '<input id="comment-name" maxlength="30" placeholder="你的昵称" value="' + esc(savedName) + '"></div>') +
        '<div class="field"><textarea id="comment-input" maxlength="2000" style="min-height:110px" placeholder="写点什么…"></textarea></div>' +
        '<div class="btn-row"><button class="btn primary" id="comment-submit">发表评论</button>' +
        '<span class="like-tip" id="comment-tip"></span></div>';
      $("comment-submit").addEventListener("click", async function () {
        var content = $("comment-input").value.trim();
        var name = user ? "笼中橘猫" : ($("comment-name").value.trim() || "访客");
        if (!content) { $("comment-tip").textContent = "内容不能为空"; return; }
        if (!user) { try { localStorage.setItem("blog-comment-name", name); } catch (e) {} }
        $("comment-submit").disabled = true;
        var res = await window.sb.from("comments").insert({
          post_slug: slug, author_id: user ? user.id : null,
          author_name: name.slice(0, 30), content: content.slice(0, 2000)
        });
        $("comment-submit").disabled = false;
        if (res.error) { $("comment-tip").textContent = "发表失败：" + res.error.message; return; }
        $("comment-input").value = "";
        loadComments();
      });
    }
    loadLikes(); loadComments(); renderBox();
  }

  return { esc: esc, normalize: normalize, loadPosts: loadPosts, loadCounts: loadCounts, mountEngagement: mountEngagement, currentUser: currentUser, visitorId: visitorId, base: base };
})();
