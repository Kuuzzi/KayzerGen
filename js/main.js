const STORAGE_KEY = "cookie-generator-files";
const KEYS_KEY = "cookie-generator-keys";
const UNLOCK_KEY = "cookie-generator-unlocked";
const ANNOUNCE_KEY = "cookie-generator-announcement";
const UPDATES_KEY = "cookie-generator-updates";
const TUTORIAL_URL = ""; // <-- paste your tutorial link here
const TELEGRAM = "https://t.me/kayzerprems";

/* ============================================================
   SHARED DATA — fetched from data/cookies.json on the repo.
   This is what makes keys + files work on EVERY device.
   If the file is missing, falls back to localStorage.
   ============================================================ */
const SHARED_JSON_URL = "data/cookies.json";
let SHARED_DATA = null;
let SHARED_LOADED = false;

async function loadSharedData() {
  if (SHARED_LOADED) return SHARED_DATA;
  SHARED_LOADED = true;
  try {
    const res = await fetch(SHARED_JSON_URL + "?v=" + Date.now());
    if (res.ok) SHARED_DATA = await res.json();
  } catch (e) {
    SHARED_DATA = null;
  }
  return SHARED_DATA;
}

/* ---------- loaders (shared first, then localStorage) ---------- */
function loadFiles() {
  if (SHARED_DATA && Array.isArray(SHARED_DATA.files) && SHARED_DATA.files.length) {
    return SHARED_DATA.files;
  }
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function loadKeys() {
  if (SHARED_DATA && Array.isArray(SHARED_DATA.keys) && SHARED_DATA.keys.length) {
    return SHARED_DATA.keys;
  }
  try { return JSON.parse(localStorage.getItem(KEYS_KEY)) || []; }
  catch { return []; }
}
function loadUpdates() {
  if (SHARED_DATA && Array.isArray(SHARED_DATA.updates) && SHARED_DATA.updates.length) {
    return SHARED_DATA.updates;
  }
  try { return JSON.parse(localStorage.getItem(UPDATES_KEY)) || []; }
  catch { return []; }
}

/* ---------- helpers ---------- */
function formatDate(ts) { return new Date(ts).toLocaleString(); }
function timeAgo(ts) {
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return m + "m ago";
  const h = Math.floor(m / 60);
  if (h < 24) return h + "h ago";
  return Math.floor(h / 24) + "d ago";
}
function isNew(ts) { return Date.now() - ts < 24 * 60 * 60 * 1000; }
function fileSize(f) {
  if (f.url) return "link";
  if (!f.data) return "?";
  const b = Math.round((f.data.length - f.data.indexOf(",") - 1) * 0.75);
  return b < 1024 ? b + " B" : (b / 1024).toFixed(1) + " KB";
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/* ---------- lock (sessionStorage — refresh = re-prompt) ---------- */
function isUnlocked() { return sessionStorage.getItem(UNLOCK_KEY) === "1"; }
function showSite() {
  document.getElementById("lock-gate").classList.add("hidden");
  document.getElementById("site-content").classList.remove("hidden");
}
function showLock() {
  document.getElementById("lock-gate").classList.remove("hidden");
  document.getElementById("site-content").classList.add("hidden");
}

/* ---------- THE FIX #1: await shared data before comparing ---------- */
async function handleKeySubmit(e) {
  e.preventDefault();
  const input = document.getElementById("key-input");
  const error = document.getElementById("key-error");
  const entered = input.value.trim().toUpperCase();
  if (!entered) return;

  // Make sure shared data is loaded before comparing keys
  if (!SHARED_LOADED) await loadSharedData();
  if (!SHARED_DATA) await loadSharedData();

  const match = loadKeys().find(k => k.value.toUpperCase() === entered);
  if (match) {
    sessionStorage.setItem(UNLOCK_KEY, "1");
    error.classList.add("hidden");
    input.value = "";
    showSite();
    bootSite();
  } else {
    error.classList.remove("hidden");
  }
}

/* ---------- render ---------- */
function renderCounts() {
  const files = loadFiles();
  const services = ["netflix", "crunchyroll", "primevideo", "hbomax", "spotify", "disneyplus"];
  services.forEach(s => {
    const sf = files.filter(f => f.service === s);
    const el = document.getElementById("count-" + s);
    if (el) el.textContent = sf.length + (sf.length === 1 ? " file" : " files");
    const up = document.getElementById("updated-" + s);
    if (up) {
      if (sf.length) {
        const latest = Math.max(...sf.map(f => f.uploadedAt));
        up.textContent = "🕒 " + timeAgo(latest);
      } else up.textContent = "No uploads yet";
    }
  });
}

function renderLatest() {
  const strip = document.getElementById("latest-strip");
  const list = document.getElementById("latest-list");
  const files = loadFiles().sort((a, b) => b.uploadedAt - a.uploadedAt).slice(0, 5);
  if (!files.length) { strip.classList.add("hidden"); return; }
  strip.classList.remove("hidden");
  const labels = { netflix: "Netflix", crunchyroll: "Crunchyroll", primevideo: "Prime Video", hbomax: "HBO Max", spotify: "Spotify", disneyplus: "Disney+" };
  list.innerHTML = "";
  files.forEach(f => {
    const item = document.createElement("div");
    item.className = "latest-item";
    item.innerHTML = `
      <span class="li-service">${labels[f.service] || f.service}</span>
      <span class="li-name">${escapeHtml(f.name)}</span>
      <span class="li-time">🕒 ${timeAgo(f.uploadedAt)}</span>
    `;
    list.appendChild(item);
  });
}

function renderResults(service) {
  const panel = document.getElementById("result-panel");
  const list = document.getElementById("result-list");
  const empty = document.getElementById("result-empty");
  const title = document.getElementById("result-title");

  const files = loadFiles().filter(f => f.service === service)
    .sort((a, b) => b.uploadedAt - a.uploadedAt).slice(0, 5);

  const labels = { netflix: "Netflix", crunchyroll: "Crunchyroll", primevideo: "Prime Video", hbomax: "HBO Max", spotify: "Spotify", disneyplus: "Disney+" };
  title.textContent = (labels[service] || service) + " — Latest Files";
  list.innerHTML = "";

  if (!files.length) {
    empty.classList.remove("hidden");
    panel.classList.remove("hidden");
    return;
  }
  empty.classList.add("hidden");

  files.forEach(f => {
    const li = document.createElement("li");
    li.className = "result-item";

    const meta = document.createElement("div");
    meta.className = "meta";
    meta.innerHTML = `
      <span class="name">📄 ${escapeHtml(f.name)} ${isNew(f.uploadedAt) ? '<span class="new-badge">🔥 NEW</span>' : ""}</span>
      <span class="date">🕒 Uploaded: ${formatDate(f.uploadedAt)}</span>
      <span class="size">📦 ${fileSize(f)}</span>
    `;

    const actions = document.createElement("div");
    actions.className = "actions";

    if (f.data || f.url) {
      const prev = document.createElement("button");
      prev.className = "btn-small";
      prev.textContent = "👁️ Preview";
      prev.addEventListener("click", () => {
        const existing = li.querySelector(".preview-box");
        if (existing) { existing.remove(); return; }
        const box = document.createElement("div");
        box.className = "preview-box";
        if (f.url) box.textContent = "Link: " + f.url;
        else {
          try {
            const text = atob(f.data.split(",")[1] || "");
            box.textContent = text.slice(0, 200) + (text.length > 200 ? "..." : "");
          } catch { box.textContent = "(preview unavailable)"; }
        }
        meta.appendChild(box);
      });
      actions.appendChild(prev);
    }

    const copy = document.createElement("button");
    copy.className = "btn-small";
    copy.textContent = "📋 Copy";
    copy.addEventListener("click", async () => {
      let payload = f.url || "";
      if (!payload && f.data) {
        try { payload = atob(f.data.split(",")[1] || ""); } catch {}
      }
      try {
        await navigator.clipboard.writeText(payload);
        copy.textContent = "✅ Copied";
        setTimeout(() => (copy.textContent = "📋 Copy"), 1200);
      } catch { alert("Copy failed"); }
    });
    actions.appendChild(copy);

    const dl = document.createElement("a");
    dl.className = "btn-primary";
    dl.textContent = "⬇️ Download";
    dl.href = f.url || f.data || "#";
    dl.target = "_blank";
    dl.rel = "noopener";
    if (!f.url && f.data) dl.download = f.name;
    dl.addEventListener("click", () => fireConfetti());
    actions.appendChild(dl);

    li.appendChild(meta);
    li.appendChild(actions);
    list.appendChild(li);
  });

  panel.classList.remove("hidden");
}

function renderUpdates() {
  const section = document.getElementById("updates-section");
  const list = document.getElementById("updates-list");
  const updates = loadUpdates().sort((a, b) => b.createdAt - a.createdAt);
  if (!updates.length) { section.classList.add("hidden"); return; }
  section.classList.remove("hidden");
  list.innerHTML = "";
  updates.forEach(u => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span class="u-date">${new Date(u.createdAt).toLocaleDateString()}</span>
      <span class="u-text">${escapeHtml(u.text)}</span>
    `;
    list.appendChild(li);
  });
}

function renderAnnouncement() {
  let text = localStorage.getItem(ANNOUNCE_KEY);
  if (SHARED_DATA && typeof SHARED_DATA.announcement === "string" && SHARED_DATA.announcement.trim()) {
    text = SHARED_DATA.announcement;
  }
  const el = document.getElementById("announcement");
  if (text && text.trim()) {
    document.getElementById("announcement-text").textContent = text;
    el.classList.remove("hidden");
  } else el.classList.add("hidden");
}

function maybeShowTgPopup() {
  if (sessionStorage.getItem("tg-popup-seen")) return;
  document.getElementById("tg-popup").classList.remove("hidden");
}

function fireConfetti() {
  const colors = ["#ff4fd8", "#9b5bff", "#4f8cff", "#4fe0ff", "#3ddc84", "#ffd93d"];
  for (let i = 0; i < 24; i++) {
    const c = document.createElement("div");
    c.style.cssText = `position:fixed;top:50%;left:50%;width:8px;height:8px;background:${colors[i % colors.length]};border-radius:2px;pointer-events:none;z-index:9999;`;
    document.body.appendChild(c);
    const angle = Math.random() * Math.PI * 2;
    const dist = 80 + Math.random() * 220;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 120;
    c.animate([
      { transform: "translate(-50%,-50%) rotate(0deg)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${Math.random()*720}deg)`, opacity: 0 }
    ], { duration: 900 + Math.random() * 400, easing: "cubic-bezier(0.2,0.8,0.4,1)" }).onfinish = () => c.remove();
  }
}

async function shareSite() {
  const url = window.location.href;
  if (navigator.share) {
    try { await navigator.share({ title: "Cookie Generator", url }); return; } catch {}
  }
  try {
    await navigator.clipboard.writeText(url);
    alert("🔗 Link copied!");
  } catch { alert(url); }
}

function openRequest() {
  document.getElementById("request-modal").classList.remove("hidden");
}
function submitRequest(e) {
  e.preventDefault();
  const name = document.getElementById("request-name").value.trim();
  const note = document.getElementById("request-note").value.trim();
  if (!name) return;
  const msg = encodeURIComponent(`📨 Service Request\nService: ${name}\nNote: ${note || "(none)"}`);
  window.open(`${TELEGRAM}?text=${msg}`, "_blank");
  document.getElementById("request-modal").classList.add("hidden");
  e.target.reset();
}

function bootSite() {
  renderCounts();
  renderLatest();
  renderUpdates();
  renderAnnouncement();
  maybeShowTgPopup();
  if (!sessionStorage.getItem("tg-banner-dismissed")) {
    document.getElementById("tg-banner").classList.remove("hidden");
  }
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  const tut = document.getElementById("tutorial-link");
  if (TUTORIAL_URL) tut.href = TUTORIAL_URL;
  else {
    tut.href = "#";
    tut.addEventListener("click", e => { e.preventDefault(); alert("Tutorial link not set yet. 📖"); });
  }

  document.getElementById("note-link").addEventListener("click", e => {
    e.preventDefault();
    document.getElementById("note-modal").classList.remove("hidden");
  });
  document.getElementById("note-close").addEventListener("click", () => {
    document.getElementById("note-modal").classList.add("hidden");
  });

  document.getElementById("request-open").addEventListener("click", openRequest);
  document.getElementById("request-close").addEventListener("click", () => {
    document.getElementById("request-modal").classList.add("hidden");
  });
  document.getElementById("request-form").addEventListener("submit", submitRequest);

  document.getElementById("popup-close").addEventListener("click", () => {
    document.getElementById("tg-popup").classList.add("hidden");
    sessionStorage.setItem("tg-popup-seen", "1");
  });

  document.getElementById("tg-banner-close").addEventListener("click", () => {
    document.getElementById("tg-banner").classList.add("hidden");
    sessionStorage.setItem("tg-banner-dismissed", "1");
  });

  document.getElementById("announcement-close").addEventListener("click", () => {
    document.getElementById("announcement").classList.add("hidden");
  });

  document.getElementById("share-btn").addEventListener("click", shareSite);

  document.querySelectorAll(".service-card").forEach(card => {
    card.addEventListener("click", () => {
      renderResults(card.dataset.service);
      document.getElementById("result-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  document.getElementById("key-form").addEventListener("submit", handleKeySubmit);

  /* ---------- THE FIX #2: gate only appears after fetch resolves ---------- */
  (async () => {
    await loadSharedData();
    if (isUnlocked()) { showSite(); bootSite(); }
    else showLock();
  })();
});
