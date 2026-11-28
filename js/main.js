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
  const empty = document.getElementById
