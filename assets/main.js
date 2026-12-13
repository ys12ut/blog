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

// ===== 首页文章列表渲染（数据来自 assets/posts.js）=====
(function () {
  var grid = document.getElementById("post-grid");
  if (!grid || !window.POSTS) return;
  var posts = window.POSTS.slice().sort(function (a, b) { return b.date.localeCompare(a.date); });
  grid.innerHTML = posts.map(function (p) {
    var tags = (p.tags || []).map(function (t) { return '<span class="tag">#' + t + "</span>"; }).join("");
    return '<article class="card reveal">' +
      '<div class="meta">' + p.date + " · ~/posts/" + p.slug + "</div>" +
      '<h3><a href="' + p.url + '">' + p.title + "</a></h3>" +
      "<p>" + p.excerpt + "</p>" +
      '<div class="tags">' + tags + "</div>" +
      '<a class="read-more" href="' + p.url + '">cat ' + p.slug + ".md →</a>" +
      "</article>";
  }).join("");
})();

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
