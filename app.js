(function () {
  "use strict";

  const params = new URLSearchParams(location.search);
  const PEEK = params.has("peek");          // ?peek  -> skip the midnight lock (for you, testing)
  let C = window.BIRTHDAY || {};
  if (params.has("draft")) {                 // ?draft -> use unsaved edits from admin.html
    try { const d = localStorage.getItem("bday-draft"); if (d) C = JSON.parse(d); } catch (e) {}
  }

  const $ = (id) => document.getElementById(id);
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? o : o[k]), C);
  const who = () => (C.nickname || C.friendName || "you").trim();
  const fill = (s) => String(s == null ? "" : s).replace(/\{name\}/g, who()).replace(/\{from\}/g, C.fromName || "");

  // ---------- theme + text ----------
  const theme = C.theme || {};
  if (theme.accent) document.documentElement.style.setProperty("--accent", theme.accent);
  if (theme.accent2) document.documentElement.style.setProperty("--accent-2", theme.accent2);
  if (theme.paper) document.documentElement.style.setProperty("--paper", theme.paper);
  document.title = fill(C.siteTitle || "a little something");

  document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = fill(get(el.dataset.t)); });

  // Hero title: put the name in italic accent
  (function () {
    const raw = fill(get("hero.title") || "Happy birthday, {name}.");
    const h = $("heroTitle");
    const cands = [who(), (C.friendName || "").trim(), (C.nickname || "").trim()].filter(Boolean);
    const name = cands.find((n) => raw.includes(n)) || who();
    const i = raw.indexOf(name);
    if (i < 0) { h.textContent = raw; return; }
    h.append(raw.slice(0, i));
    const em = document.createElement("em"); em.textContent = name; h.append(em);
    h.append(raw.slice(i + name.length));
  })();

  if (C.birthDate) {
    const days = Math.floor((Date.now() - new Date(C.birthDate).getTime()) / 864e5);
    if (days > 0) { $("daysLine").textContent = days.toLocaleString("en-IN") + " days of you so far. Good ones, mostly."; $("daysLine").hidden = false; }
  }
  $("madeBy").textContent = fill(get("ending.madeBy") || "");

  // ---------- screens ----------
  const unlockAt = new Date(C.unlockAt || 0).getTime();
  const isOpen = () => PEEK || Date.now() >= unlockAt;

  function showLock() {
    $("lock").hidden = false;
    const lines = (get("lock.lines") || []).map(fill).filter(Boolean);
    let li = 0;
    const lineEl = $("lockLine");
    if (lines.length) {
      lineEl.textContent = lines[0];
      setInterval(() => {
        lineEl.style.opacity = 0;
        setTimeout(() => { li = (li + 1) % lines.length; lineEl.textContent = lines[li]; lineEl.style.opacity = 1; }, 500);
      }, 4500);
    }
    const pad = (n) => String(n).padStart(2, "0");
    const tick = () => {
      const ms = unlockAt - Date.now();
      if (ms <= 0) { $("lock").hidden = true; showIntro(); return; }
      const s = Math.floor(ms / 1000);
      $("cd-d").textContent = pad(Math.floor(s / 86400));
      $("cd-h").textContent = pad(Math.floor(s / 3600) % 24);
      $("cd-m").textContent = pad(Math.floor(s / 60) % 60);
      $("cd-s").textContent = pad(s % 60);
      setTimeout(tick, 1000 - (Date.now() % 1000));
    };
    tick();
  }

  function showIntro() {
    $("intro").hidden = false;
    const enter = () => {
      $("gift").classList.add("open");
      startMusic();
      burst(160);
      setTimeout(() => {
        $("intro").hidden = true;
        $("site").hidden = false;
        window.scrollTo(0, 0);
        buildSite();
      }, 700);
    };
    $("enterBtn").addEventListener("click", enter, { once: true });
    $("gift").addEventListener("click", enter, { once: true });
  }

  // ---------- music ----------
  const audio = $("music");
  if (get("music.file")) {
    $("soundHintText").textContent = fill(get("music.hint") || "sound on — there's a song in here");
    $("soundHint").hidden = false;
  }
  function toast(text, ms) {
    const t = document.createElement("div");
    t.className = "toast";
    t.innerHTML = '<span class="speaker" aria-hidden="true"><i></i><i></i><i></i></span>';
    const s = document.createElement("span"); s.textContent = text; t.append(s);
    document.body.append(t);
    requestAnimationFrame(() => requestAnimationFrame(() => t.classList.add("show")));
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 500); }, ms || 4000);
  }
  function startMusic() {
    const file = get("music.file");
    if (!file) return;
    audio.src = file;
    audio.volume = 1;
    $("musicBtn").hidden = false;
    audio.play().then(() => {
      $("musicBtn").classList.add("playing");
      setTimeout(() => toast(fill(get("music.toast") || "can't hear it? press volume up 🔊"), 4500), 900);
    }).catch(() => {
      toast("tap ♪ in the corner to play the music", 5000);
    });
  }
  $("musicBtn").addEventListener("click", () => {
    if (audio.paused) { audio.play(); $("musicBtn").classList.add("playing"); }
    else { audio.pause(); $("musicBtn").classList.remove("playing"); }
  });

  // ---------- memories ----------
  const IMG = /\.(jpe?g|png|webp|gif|avif)$/i;
  const fileOf = (src) => decodeURIComponent(String(src).split("/").pop());
  const captionFromFile = (f) => f.replace(/\.[^.]+$/, "").replace(/^[\d\s._-]+/, "").replace(/[-_]+/g, " ").trim();

  function repoInfo() {
    if (get("memories.repo")) { const [o, r] = get("memories.repo").split("/"); return { owner: o, repo: r }; }
    const host = location.hostname;
    if (!host.endsWith(".github.io")) return null;
    const owner = host.split(".")[0];
    const first = location.pathname.split("/").filter(Boolean)[0];
    const repo = first && !first.includes(".") ? first : host;
    return { owner, repo };
  }

  async function repoPhotos() {
    const info = repoInfo();
    if (!info || get("memories.autoLoadFromRepo") === false) return [];
    const branch = get("memories.branch");
    const url = `https://api.github.com/repos/${info.owner}/${info.repo}/contents/photos${branch ? "?ref=" + branch : ""}`;
    try {
      const r = await fetch(url);
      if (!r.ok) return [];
      const list = await r.json();
      return list.filter((f) => f.type === "file" && IMG.test(f.name))
        .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))
        .map((f) => "photos/" + f.name);
    } catch (e) { return []; }
  }

  async function loadMemories() {
    const listed = (get("memories.items") || []).filter((m) => m && m.src);
    const known = new Set(listed.map((m) => fileOf(m.src)));
    const extra = (await repoPhotos()).filter((src) => !known.has(fileOf(src))).map((src) => ({ src }));
    return listed.concat(extra);
  }

  function rand(i, salt) { const x = Math.sin(i * 9301 + salt * 49297) * 233280; return x - Math.floor(x); }

  async function buildMemories() {
    const items = await loadMemories();
    const tl = $("timeline");
    if (!items.length) { $("emptyNote").hidden = false; return; }
    items.forEach((m, i) => {
      const wrap = document.createElement("div");
      wrap.className = "memory";
      const card = document.createElement("figure");
      card.className = "polaroid";
      card.style.setProperty("--r", (rand(i, 1) * 6 - 3).toFixed(1) + "deg");
      card.style.setProperty("--tr", (rand(i, 2) * 10 - 5).toFixed(1) + "deg");
      const img = document.createElement("img");
      img.loading = "lazy"; img.src = m.src;
      const cap = fill(m.caption != null && m.caption !== "" ? m.caption : captionFromFile(fileOf(m.src)));
      img.alt = cap;
      img.onerror = () => { wrap.remove(); };
      card.append(img);
      if (cap) { const c = document.createElement("figcaption"); c.className = "cap"; c.textContent = cap; card.append(c); }
      if (m.date) { const d = document.createElement("p"); d.className = "date"; d.textContent = m.date; card.append(d); }
      card.addEventListener("click", () => openLightbox(m.src, cap));
      wrap.append(card);
      tl.append(wrap);
      observer.observe(wrap);
    });
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("seen"); observer.unobserve(e.target); } });
  }, { threshold: 0.15 });

  function openLightbox(src, cap) {
    $("lbImg").src = src; $("lbImg").alt = cap; $("lbCap").textContent = cap;
    $("lightbox").hidden = false;
  }
  $("lightbox").addEventListener("click", () => { $("lightbox").hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") $("lightbox").hidden = true; });

  // ---------- cake ----------
  let micStream = null, micCtx = null;
  function buildCake() {
    const n = Math.max(1, Math.min(9, parseInt(get("cake.candles"), 10) || 5));
    const box = $("candles");
    box.innerHTML = "";
    for (let i = 0; i < n; i++) {
      const c = document.createElement("div");
      c.className = "candle";
      c.style.height = 44 + Math.round(rand(i, 3) * 20) + "px";
      const f = document.createElement("div"); f.className = "flame";
      c.append(f);
      c.addEventListener("click", () => blowOut(c));
      box.append(c);
    }
  }
  function litCandles() { return [...document.querySelectorAll(".candle:not(.out)")]; }
  function blowOut(c) {
    if (!c || c.classList.contains("out")) return;
    c.classList.add("out");
    if (!litCandles().length) cakeDone();
  }
  function cakeDone() {
    stopMic();
    $("cakeDone").textContent = fill(get("cake.doneText") || "");
    $("cakeDone").hidden = false;
    $("micBtn").hidden = true;
    burst(220);
    unlockLetter();
  }

  $("micBtn").addEventListener("click", async () => {
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      $("micBtn").textContent = "no mic — just tap the flames";
      $("micBtn").disabled = true;
      return;
    }
    micCtx = new (window.AudioContext || window.webkitAudioContext)();
    const src = micCtx.createMediaStreamSource(micStream);
    const an = micCtx.createAnalyser();
    an.fftSize = 1024;
    src.connect(an);
    const buf = new Float32Array(an.fftSize);
    $("micBtn").textContent = "now blow 🌬️";
    $("micBtn").disabled = true;
    $("meter").hidden = false;
    let hot = 0, last = 0;
    const loop = (t) => {
      if (!micStream) return;
      an.getFloatTimeDomainData(buf);
      let sum = 0; for (let i = 0; i < buf.length; i++) sum += buf[i] * buf[i];
      const rms = Math.sqrt(sum / buf.length);
      $("meterFill").style.width = Math.min(100, rms * 400) + "%";
      if (rms > 0.12) hot++; else hot = Math.max(0, hot - 1);
      if (hot > 6 && t - last > 220) {          // sustained blow -> put out one candle at a time
        const lit = litCandles();
        blowOut(lit[Math.floor(Math.random() * lit.length)]);
        last = t;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
  function stopMic() {
    if (micStream) micStream.getTracks().forEach((t) => t.stop());
    micStream = null;
    if (micCtx) micCtx.close().catch(() => {});
    micCtx = null;
    $("meter").hidden = true;
  }

  // ---------- letter ----------
  function buildLetter() {
    $("salutation").textContent = fill(get("letter.salutation"));
    $("signoff").textContent = fill(get("letter.signoff"));
    $("signature").textContent = fill(get("letter.signature"));
    const body = $("letterBody");
    body.innerHTML = "";
    fill(get("letter.body")).split(/\n\s*\n/).forEach((para) => {
      const p = document.createElement("p");
      p.className = "line";
      para.split("\n").forEach((ln, i) => { if (i) p.append(document.createElement("br")); p.append(ln); });
      body.append(p);
    });
  }
  function unlockLetter() {
    $("envelope").classList.remove("locked");
    $("letterLockMsg").textContent = "tap the seal.";
    setTimeout(() => $("letter").scrollIntoView({ behavior: "smooth" }), 1600);
  }
  $("seal").addEventListener("click", () => {
    const env = $("envelope");
    if (env.classList.contains("locked") || env.classList.contains("opened")) return;
    env.classList.add("opened");
    $("letterLockMsg").hidden = true;
    setTimeout(() => {
      $("paper").hidden = false;
      const lines = [$("salutation"), ...document.querySelectorAll("#letterBody .line"), $("signoff"), $("signature")];
      lines.forEach((el) => el.classList.add("line"));
      lines.forEach((el, i) => setTimeout(() => el.classList.add("show"), 400 + i * 900));
      setTimeout(() => $("paper").scrollIntoView({ behavior: "smooth", block: "start" }), 300);
      setTimeout(() => burst(90), 400 + lines.length * 900);
    }, 700);
  });

  $("replayBtn").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  let built = false;
  function buildSite() {
    if (built) return; built = true;
    buildMemories();
    buildCake();
    buildLetter();
  }

  // ---------- confetti ----------
  const cv = $("confetti"), cx = cv.getContext("2d");
  let bits = [], running = false;
  const colors = () => [getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#c2410c",
    getComputedStyle(document.documentElement).getPropertyValue("--accent-2").trim() || "#2f5d50", "#ffcf4a", "#e9b7a4", "#fffdf8"];
  function size() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; }
  addEventListener("resize", size); size();
  function burst(n) {
    const cs = colors();
    for (let i = 0; i < n; i++) {
      bits.push({
        x: innerWidth * (0.2 + Math.random() * 0.6), y: innerHeight * 0.35,
        vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4,
        w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
        r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3,
        c: cs[i % cs.length], life: 0
      });
    }
    if (!running) { running = true; requestAnimationFrame(draw); }
  }
  function draw() {
    cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    cx.clearRect(0, 0, innerWidth, innerHeight);
    bits = bits.filter((b) => b.y < innerHeight + 40 && b.life < 400);
    bits.forEach((b) => {
      b.vy += 0.32; b.vx *= 0.985; b.x += b.vx; b.y += b.vy; b.r += b.vr; b.life++;
      cx.save(); cx.translate(b.x, b.y); cx.rotate(b.r);
      cx.fillStyle = b.c; cx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h * Math.abs(Math.cos(b.life * 0.1)));
      cx.restore();
    });
    if (bits.length) requestAnimationFrame(draw); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
  }

  // ---------- tap sparkle ----------
  const SPARKS = ["♥", "✦", "♥", "✶", "•"];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.addEventListener("pointerdown", (e) => {
    if (reduce || e.button > 0) return;
    if (!$("lightbox").hidden) return;
    const ring = document.createElement("span");
    ring.className = "ring";
    ring.style.left = e.clientX + "px"; ring.style.top = e.clientY + "px";
    document.body.append(ring);
    setTimeout(() => ring.remove(), 550);
    const cs = colors();
    for (let i = 0; i < 6; i++) {
      const s = document.createElement("span");
      s.className = "spark";
      s.textContent = SPARKS[i % SPARKS.length];
      const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.6;
      const d = 26 + Math.random() * 22;
      s.style.left = e.clientX + "px"; s.style.top = e.clientY + "px";
      s.style.setProperty("--dx", Math.cos(a) * d + "px");
      s.style.setProperty("--dy", Math.sin(a) * d + "px");
      s.style.setProperty("--rot", (Math.random() * 90 - 45) + "deg");
      s.style.color = cs[i % 3 === 2 ? 2 : i % 2];
      s.style.fontSize = 10 + Math.random() * 8 + "px";
      document.body.append(s);
      setTimeout(() => s.remove(), 750);
    }
  }, { passive: true });

  // ---------- go ----------
  if (isOpen()) showIntro(); else showLock();
})();
