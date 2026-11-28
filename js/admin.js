const STORAGE_KEY = "cookie-generator-files";
const KEYS_KEY = "cookie-generator-keys";
const ANNOUNCE_KEY = "cookie-generator-announcement";
const UPDATES_KEY = "cookie-generator-updates";
const ADMIN_PASS_PLAIN = "Zucram123";

function loadFiles() { try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; } catch { return []; } }
function saveFiles(f) { localStorage.setItem(STORAGE_KEY, JSON.stringify(f)); }
function loadKeys() { try { return JSON.parse(localStorage.getItem(KEYS_KEY)) || []; } catch { return []; } }
function saveKeys(k) { localStorage.setItem(KEYS_KEY, JSON.stringify(k)); }
function loadUpdates() { try { return JSON.parse(localStorage.getItem(UPDATES_KEY)) || []; } catch { return []; } }
function saveUpdates(u) { localStorage.setItem(UPDATES_KEY, JSON.stringify(u)); }

function formatDate(ts) { return new Date(ts).toLocaleString(); }
function isToday(ts) {
  const d = new Date(ts), n = new Date();
  return d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
}
function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function handleAdminLogin(e) {
  e.preventDefault();
  const pass = document.getElementById("admin-pass").value;
  if (pass === ADMIN_PASS_PLAIN) {
    sessionStorage.setItem("admin-unlocked", "1");
    document.getElementById("admin-gate").classList.add("hidden");
    document.getElementById("admin-content").classList.remove("hidden");
    bootAdmin();
  } else {
    document.getElementById("admin-error").classList.remove("hidden");
  }
}

function renderStats() {
  const files = loadFiles();
  const keys = loadKeys();
  document.getElementById("stat-files").textContent = files.length;
  document.getElementById("stat-keys").textContent = keys.length;
  document.getElementById("stat-today").textContent = files.filter(f => isToday(f.uploadedAt)).length;
  document.getElementById("stat-keys-today").textContent = keys.filter(k => isToday(k.createdAt)).length;
}

/* ---------- export / import ---------- */
function exportAll() {
  const data = {
    version: 1, exportedAt: Date.now(),
    files: loadFiles(), keys: loadKeys(), updates: loadUpdates(),
    announcement: localStorage.getItem(ANNOUNCE_KEY) || ""
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cookie-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/* ---------- THE GITHUB / VERCEL EXPORT ---------- */
function exportForGithub() {
  const data = {
    updatedAt: Date.now(),
    files: loadFiles(),
    keys: loadKeys(),
    updates: loadUpdates(),
    announcement: localStorage.getItem(ANNOUNCE_KEY) || ""
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "cookies.json";
  a.click();
  URL.revokeObjectURL(url);
  alert("✅ cookies.json downloaded.\n\nNow upload it to your repo's data/ folder and commit.");
}

function importAll(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (data.files) saveFiles(data.files);
      if (data.keys) saveKeys(data.keys);
      if (data.updates) saveUpdates(data.updates);
      if (typeof data.announcement === "string") localStorage.setItem(ANNOUNCE_KEY, data.announcement);
      renderStats();
      renderKeyManage();
      renderAdminList();
      renderUpdatesAdmin();
      document.getElementById("announcement-input").value = data.announcement || "";
      alert("✅ Imported!");
    } catch { alert("❌ Invalid backup file"); }
  };
  reader.readAsText(file);
}

/* ---------- announcement / updates ---------- */
function saveAnnouncement(e) {
  e.preventDefault();
  localStorage.setItem(ANNOUNCE_KEY, document.getElementById("announcement-input").value);
  alert("✅ Announcement saved");
}

function postUpdate(e) {
  e.preventDefault();
  const input = document.getElementById("update-input");
  const text = input.value.trim();
  if (!text) return;
  const updates = loadUpdates();
  updates.push({ id: crypto.randomUUID(), text, createdAt: Date.now() });
  saveUpdates(updates);
  input.value = "";
  renderUpdatesAdmin();
}

function renderUpdatesAdmin() {
  const container = document.getElementById("updates-admin-list");
  const updates = loadUpdates().sort((a, b) => b.createdAt - a.createdAt);
  container.innerHTML = "";
  if (!updates.length) { container.innerHTML = '<p class="empty">No updates yet.</p>'; return; }
  updates.forEach(u => {
    const row = document.createElement("div");
    row.className = "key-row";
    row.innerHTML = `
      <div>
        <div class="key-val">${escapeHtml(u.text)}</div>
        <div class="key-meta">🕒 ${formatDate(u.createdAt)}</div>
      </div>
    `;
    const del = document.createElement("button");
    del.className = "btn-danger";
    del.textContent = "🗑️ Delete";
    del.addEventListener("click", () => {
      if (!confirm("Delete this update?")) return;
      saveUpdates(loadUpdates().filter(x => x.id !== u.id));
      renderUpdatesAdmin();
    });
    row.appendChild(del);
    container.appendChild(row);
  });
}

/* ---------- keys ---------- */
function makeKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const seg = n => Array.from({ length: n }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `CK-${seg(4)}-${seg(4)}-${seg(4)}`;
}

function handleKeyGen(e) {
  e.preventDefault();
  const count = Math.max(1, Math.min(100, parseInt(document.getElementById("key-count").value) || 1));
  const keys = loadKeys();
  const generated = [];
  for (let i = 0; i < count; i++) {
    let val;
    do { val = makeKey(); } while (keys.some(k => k.value === val));
    const key = { id: crypto.randomUUID(), value: val, createdAt: Date.now() };
    keys.push(key);
    generated.push(key);
  }
  saveKeys(keys);
  const output = document.getElementById("key-output");
  const list = document.getElementById("key-output-list");
  list.innerHTML = "";
  generated.forEach(k => {
    const chip = document.createElement("span");
    chip.className = "key-chip";
    chip.textContent = k.value;
    chip.title = "Click to copy";
    chip.addEventListener("click", () => {
      navigator.clipboard.writeText(k.value);
      chip.classList.add("copied");
      chip.textContent = "✅ " + k.value;
      setTimeout(() => { chip.classList.remove("copied"); chip.textContent = k.value; }, 1200);
    });
    list.appendChild(chip);
  });
  output.classList.remove("hidden");
  renderKeyManage();
  renderStats();
}

function renderKeyManage() {
  const container = document.getElementById("key-manage");
  const keys = loadKeys().sort((a, b) => b.createdAt - a.createdAt);
  container.innerHTML = "";
  if (!keys.length) { container.innerHTML = '<p class="empty">No keys generated yet. 🔑</p>'; return; }
  keys.forEach(k => {
    const row = document.createElement("div");
    row.className = "key-row";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.dataset.keyId = k.id; cb.className = "key-cb";
    const info = document.createElement("div");
    info.style.flex = "1";
    info.innerHTML = `
      <div class="key-val">${escapeHtml(k.value)}</div>
      <div class="key-meta">🕒 Created: ${formatDate(k.createdAt)}</div>
    `;
    const actions = document.createElement("div");
    actions.className = "key-actions";
    const copyBtn = document.createElement("button");
    copyBtn.className = "btn-ghost"; copyBtn.textContent = "📋 Copy";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(k.value);
      copyBtn.textContent = "✅ Copied";
      setTimeout(() => (copyBtn.textContent = "📋 Copy"), 1200);
    });
    const delBtn = document.createElement("button");
    delBtn.className = "btn-danger"; delBtn.textContent = "🗑️";
    delBtn.addEventListener("click", () => {
      if (!confirm(`Delete key ${k.value}?`)) return;
      saveKeys(loadKeys().filter(x => x.id !== k.id));
      renderKeyManage(); renderStats();
    });
    actions.appendChild(copyBtn); actions.appendChild(delBtn);
    row.appendChild(cb); row.appendChild(info); row.appendChild(actions);
    container.appendChild(row);
  });
}

function deleteSelectedKeys() {
  const checked = Array.from(document.querySelectorAll(".key-cb:checked")).map(c => c.dataset.keyId);
  if (!checked.length) return alert("Select some keys first");
  if (!confirm(`Delete ${checked.length} key(s)?`)) return;
  saveKeys(loadKeys().filter(k => !checked.includes(k.id)));
  renderKeyManage(); renderStats();
  document.getElementById("key-select-all").checked = false;
}

/* ---------- files ---------- */
function renderAdminList() {
  const container = document.getElementById("admin-list");
  const files = loadFiles().sort((a, b) => b.uploadedAt - a.uploadedAt);
  container.innerHTML = "";
  if (!files.length) { container.innerHTML = '<p class="empty">No files uploaded yet. 📭</p>'; return; }
  files.forEach(f => {
    const item = document.createElement("div");
    item.className = "admin-item";
    const cb = document.createElement("input");
    cb.type = "checkbox"; cb.dataset.fileId = f.id; cb.className = "file-cb";
    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML = `
      <span class="tag">${escapeHtml(f.service)}</span>
      <span class="name">📄 ${escapeHtml(f.name)}</span>
      <span class="date">🕒 Uploaded: ${formatDate(f.uploadedAt)}</span>
      <span class="src">${f.url ? "🔗 Link: " + escapeHtml(f.url) : "📁 File upload"}</span>
    `;
    const del = document.createElement("button");
    del.className = "btn-danger"; del.textContent = "🗑️ Delete";
    del.addEventListener("click", () => {
      if (!confirm("Delete this file?")) return;
      saveFiles(loadFiles().filter(x => x.id !== f.id));
      renderAdminList(); renderStats();
    });
    item.appendChild(cb); item.appendChild(info); item.appendChild(del);
    container.appendChild(item);
  });
}

function deleteSelectedFiles() {
  const checked = Array.from(document.querySelectorAll(".file-cb:checked")).map(c => c.dataset.fileId);
  if (!checked.length) return alert("Select some files first");
  if (!confirm(`Delete ${checked.length} file(s)?`)) return;
  saveFiles(loadFiles().filter(f => !checked.includes(f.id)));
  renderAdminList(); renderStats();
  document.getElementById("file-select-all").checked = false;
}

function handleUpload(e) {
  e.preventDefault();
  const service = document.getElementById("service-select").value;
  const fileInput = document.getElementById("file-input");
  const linkInput = document.getElementById("link-input").value.trim();
  const files = Array.from(fileInput.files || []);

  if (!files.length && !linkInput) {
    alert("Upload at least one .txt file or paste a link.");
    return;
  }

  const all = loadFiles();

  if (files.length) {
    let pending = files.length;
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = () => {
        all.push({ id: crypto.randomUUID(), service, name: file.name, url: null, data: reader.result, uploadedAt: Date.now() });
        if (--pending === 0) {
          saveFiles(all);
          e.target.reset();
          renderAdminList(); renderStats();
          alert(`✅ Added ${files.length} file(s)`);
        }
      };
      reader.readAsDataURL(file);
    });
  } else {
    let name = linkInput.split("/").pop() || "cookie.txt";
    if (!name.includes(".")) name += ".txt";
    all.push({ id: crypto.randomUUID(), service, name, url: linkInput, data: null, uploadedAt: Date.now() });
    saveFiles(all);
    e.target.reset();
    renderAdminList(); renderStats();
  }
}

function bootAdmin() {
  renderStats();
  renderKeyManage();
  renderAdminList();
  renderUpdatesAdmin();
  const ann = localStorage.getItem(ANNOUNCE_KEY);
  if (ann) document.getElementById("announcement-input").value = ann;
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  if (sessionStorage.getItem("admin-unlocked") === "1") {
    document.getElementById("admin-gate").classList.add("hidden");
    document.getElementById("admin-content").classList.remove("hidden");
    bootAdmin();
  }

  document.getElementById("admin-form").addEventListener("submit", handleAdminLogin);
  document.getElementById("logout-btn").addEventListener("click", () => {
    sessionStorage.removeItem("admin-unlocked");
    location.reload();
  });
  document.getElementById("export-btn").addEventListener("click", exportAll);
  document.getElementById("export-github-btn").addEventListener("click", exportForGithub);
  document.getElementById("import-input").addEventListener("change", e => {
    if (e.target.files[0]) importAll(e.target.files[0]);
  });
  document.getElementById("announcement-form").addEventListener("submit", saveAnnouncement);
  document.getElementById("update-form").addEventListener("submit", postUpdate);
  document.getElementById("key-gen-form").addEventListener("submit", handleKeyGen);
  document.getElementById("upload-form").addEventListener("submit", handleUpload);
  document.getElementById("key-delete-selected").addEventListener("click", deleteSelectedKeys);
  document.getElementById("file-delete-selected").addEventListener("click", deleteSelectedFiles);
  document.getElementById("key-select-all").addEventListener("change", e => {
    document.querySelectorAll(".key-cb").forEach(cb => (cb.checked = e.target.checked));
  });
  document.getElementById("file-select-all").addEventListener("change", e => {
    document.querySelectorAll(".file-cb").forEach(cb => (cb.checked = e.target.checked));
  });
});
