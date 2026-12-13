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
        a.textContent = "~/登录";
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

  return { esc: esc, normalize: normalize, loadPosts: loadPosts, currentUser: currentUser, visitorId: visitorId, base: base };
})();
