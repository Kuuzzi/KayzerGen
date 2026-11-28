const STORAGE_KEY = "cookie-generator-files";
const KEYS_KEY = "cookie-generator-keys";

/* ---------- storage ---------- */
function loadFiles() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}
function saveFiles(files) { localStorage.setItem(STORAGE_KEY, JSON.stringify(files)); }

function loadKeys() {
  try { return JSON.parse(localStorage.getItem(KEYS_KEY)) || []; }
  catch { return []; }
}
function saveKeys(keys) { localStorage.setItem(KEYS_KEY, JSON.stringify(keys)); }

function formatDate(ts) { return new Date(ts).toLocaleString(); }

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

/* ---------- key generation ---------- */
function makeKey() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const seg = n => Array.from({ length: n }, () =>
    chars[Math.floor(Math.random() * chars.length)]).join("");
  return `CK-${seg(4)}-${seg(4)}-${seg(4)}`;
}

function renderKeyManage() {
  const container = document.getElementById("key-manage");
  const keys = loadKeys().sort((a, b) => b.createdAt - a.createdAt);
  container.innerHTML = "";

  if (!keys.length) {
    container.innerHTML = '<p class="empty">No keys generated yet. 🔑</p>';
    return;
  }

  keys.forEach(k => {
    const row = document.createElement("div");
    row.className = "key-row";

    const info = document.createElement("div");
    info.innerHTML = `
      <div class="key-val">${escapeHtml(k.value)}</div>
      <div class="key-meta">🕒 Created: ${formatDate(k.createdAt)}</div>
    `;

    const actions = document.createElement("div");
    actions.className = "key-actions";

    const copyBtn = document.createElement("button");
    copyBtn.className = "btn-ghost";
    copyBtn.textContent = "📋 Copy";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard.writeText(k.value);
      copyBtn.textContent = "✅ Copied";
      setTimeout(() => (copyBtn.textContent = "📋 Copy"), 1200);
    });

    const delBtn = document.createElement("button");
    delBtn.className = "btn-danger";
    delBtn.textContent = "🗑️ Delete";
    delBtn.addEventListener("click", () => {
      if (!confirm(`Delete key ${k.value}? 🗑️`)) return;
      saveKeys(loadKeys().filter(x => x.id !== k.id));
      renderKeyManage();
    });

    actions.appendChild(copyBtn);
    actions.appendChild(delBtn);
    row.appendChild(info);
    row.appendChild(actions);
    container.appendChild(row);
  });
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
      setTimeout(() => {
        chip.classList.remove("copied");
        chip.textContent = k.value;
      }, 1200);
    });
    list.appendChild(chip);
  });
  output.classList.remove("hidden");

  renderKeyManage();
}

/* ---------- admin file list ---------- */
function renderAdminList() {
  const container = document.getElementById("admin-list");
  const files = loadFiles().sort((a, b) => b.uploadedAt - a.uploadedAt);
  container.innerHTML = "";

  if (!files.length) {
    container.innerHTML = '<p class="empty">No files uploaded yet. 📭</p>';
    return;
  }

  files.forEach(f => {
    const item = document.createElement("div");
    item.className = "admin-item";

    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML = `
      <span class="tag">${escapeHtml(f.service)}</span>
      <span class="name">📄 ${escapeHtml(f.name)}</span>
      <span class="date">🕒 Uploaded: ${formatDate(f.uploadedAt)}</span>
      <span class="src">${f.url ? "🔗 Link: " + escapeHtml(f.url) : "📁 File upload"}</span>
    `;

    const del = document.createElement("button");
    del.className = "btn-danger";
    del.textContent = "🗑️ Delete";
    del.addEventListener("click", () => {
      if (!confirm("Delete this file? 🗑️")) return;
      saveFiles(loadFiles().filter(x => x.id !== f.id));
      renderAdminList();
    });

    item.appendChild(info);
    item.appendChild(del);
    container.appendChild(item);
  });
}

/* ---------- upload ---------- */
function handleUpload(e) {
  e.preventDefault();

  const service = document.getElementById("service-select").value;
  const fileInput = document.getElementById("file-input");
  const linkInput = document.getElementById("link-input").value.trim();
  const file = fileInput.files[0];

  if (!file && !linkInput) {
    alert("Upload a .txt file or paste a link. 📎");
    return;
  }

  const files = loadFiles();

  if (file) {
    const reader = new FileReader();
    reader.onload = () => {
      files.push({
        id: crypto.randomUUID(),
        service,
        name: file.name,
        url: null,
        data: reader.result,
        uploadedAt: Date.now()
      });
      saveFiles(files);
      e.target.reset();
      renderAdminList();
    };
    reader.readAsDataURL(file);
  } else {
    let name = linkInput.split("/").pop() || "cookie.txt";
    if (!name.includes(".")) name += ".txt";
    files.push({
      id: crypto.randomUUID(),
      service,
      name,
      url: linkInput,
      data: null,
      uploadedAt: Date.now()
    });
    saveFiles(files);
    e.target.reset();
    renderAdminList();
  }
}

/* ---------- boot ---------- */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();
  renderKeyManage();
  renderAdminList();
  document.getElementById("key-gen-form").addEventListener("submit", handleKeyGen);
  document.getElementById("upload-form").addEventListener("submit", handleUpload);
});
