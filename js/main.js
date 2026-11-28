const STORAGE_KEY = "cookie-generator-files";
const KEYS_KEY = "cookie-generator-keys";
const UNLOCK_KEY = "cookie-generator-unlocked";
const TUTORIAL_URL = ""; // <-- paste your tutorial link here

/* ---------- storage helpers ---------- */
function loadFiles() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function loadKeys() {
  try { return JSON.parse(localStorage.getItem(KEYS_KEY)) || []; }
  catch { return []; }
}

function formatDate(ts) { return new Date(ts).toLocaleString(); }

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/* ---------- lock gate ---------- */
function isUnlocked() {
  return localStorage.getItem(UNLOCK_KEY) === "1";
}

function showSite() {
  document.getElementById("lock-gate").classList.add("hidden");
  document.getElementById("site-content").classList.remove("hidden");
}

function showLock() {
  document.getElementById("lock-gate").classList.remove("hidden");
  document.getElementById("site-content").classList.add("hidden");
}

function handleKeySubmit(e) {
  e.preventDefault();
  const input = document.getElementById("key-input");
  const error = document.getElementById("key-error");
  const entered = input.value.trim().toUpperCase();

  if (!entered) return;

  const keys = loadKeys();
  const match = keys.find(k => k.value.toUpperCase() === entered);

  if (match) {
    localStorage.setItem(UNLOCK_KEY, "1");
    error.classList.add("hidden");
    input.value = "";
    showSite();
    renderCounts();
    maybeShowTgPopup();
  } else {
    error.classList.remove("hidden");
  }
}

/* ---------- render ---------- */
function renderCounts() {
  const files = loadFiles();
  const services = ["netflix", "crunchyroll", "primevideo", "hbomax", "spotify", "disneyplus"];
  services.forEach(s => {
    const count = files.filter(f => f.service === s).length;
    const el = document.getElementById("count-" + s);
    if (el) el.textContent = count + (count === 1 ? " file" : " files");
  });
}

function renderResults(service) {
  const panel = document.getElementById("result-panel");
  const list = document.getElementById("result-list");
  const empty = document.getElementById("result-empty");
  const title = document.getElementById("result-title");

  const files = loadFiles()
    .filter(f => f.service === service)
    .sort((a, b) => b.uploadedAt - a.uploadedAt)
    .slice(0, 5);

  const labels = {
    netflix: "🎬 Netflix", crunchyroll: "🍥 Crunchyroll",
    primevideo: "📺 Prime Video", hbomax: "🎭 HBO Max",
    spotify: "🎵 Spotify", disneyplus: "🏰 Disney+"
  };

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
      <span class="name">📄 ${escapeHtml(f.name)}</span>
      <span class="date">🕒 Uploaded: ${formatDate(f.uploadedAt)}</span>
    `;

    const btn = document.createElement("a");
    btn.className = "btn-primary";
    btn.textContent = "⬇️ Download";
    btn.href = f.url || f.data || "#";
    btn.target = "_blank";
    btn.rel = "noopener";
    if (!f.url && f.data) {
      btn.href = f.data;
      btn.download = f.name;
    }

    li.appendChild(meta);
    li.appendChild(btn);
    list.appendChild(li);
  });

  panel.classList.remove("hidden");
}

/* ---------- telegram popup ---------- */
function maybeShowTgPopup() {
  if (sessionStorage.getItem("tg-popup-seen")) return;
  document.getElementById("tg-popup").classList.remove("hidden");
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  // tutorial
  const tut = document.getElementById("tutorial-link");
  if (TUTORIAL_URL) {
    tut.href = TUTORIAL_URL;
  } else {
    tut.href = "#";
    tut.addEventListener("click", e => {
      e.preventDefault();
      alert("Tutorial link not set yet. 📖");
    });
  }

  // note modal
  const noteModal = document.getElementById("note-modal");
  document.getElementById("note-link").addEventListener("click", e => {
    e.preventDefault();
    noteModal.classList.remove("hidden");
  });
  document.getElementById("note-close").addEventListener("click", () => {
    noteModal.classList.add("hidden");
  });

  // telegram popup close
  document.getElementById("popup-close").addEventListener("click", () => {
    document.getElementById("tg-popup").classList.add("hidden");
    sessionStorage.setItem("tg-popup-seen", "1");
  });

  // service cards
  document.querySelectorAll(".service-card").forEach(card => {
    card.addEventListener("click", () => {
      renderResults(card.dataset.service);
      document.getElementById("result-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  // lock gate
  document.getElementById("key-form").addEventListener("submit", handleKeySubmit);

  if (isUnlocked()) {
    showSite();
    renderCounts();
    maybeShowTgPopup();
  } else {
    showLock();
  }
});
