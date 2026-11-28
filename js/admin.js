const STORAGE_KEY = "cookie-generator-files";

function loadFiles() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveFiles(files) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

function formatDate(ts) {
  return new Date(ts).toLocaleString();
}

function renderAdminList() {
  const container = document.getElementById("admin-list");
  const files = loadFiles().sort((a, b) => b.uploadedAt - a.uploadedAt);
  container.innerHTML = "";

  if (!files.length) {
    container.innerHTML = '<p class="empty">No files uploaded yet.</p>';
    return;
  }

  files.forEach(f => {
    const item = document.createElement("div");
    item.className = "admin-item";

    const info = document.createElement("div");
    info.className = "info";
    info.innerHTML = `
      <span class="tag">${escapeHtml(f.service)}</span>
      <span class="name">${escapeHtml(f.name)}</span>
      <span class="date">Uploaded: ${formatDate(f.uploadedAt)}</span>
      <span class="src">${f.url ? "Link: " + escapeHtml(f.url) : "File upload"}</span>
    `;

    const del = document.createElement("button");
    del.className = "btn-danger";
    del.textContent = "Delete";
    del.addEventListener("click", () => {
      if (!confirm("Delete this file?")) return;
      const remaining = loadFiles().filter(x => x.id !== f.id);
      saveFiles(remaining);
      renderAdminList();
    });

    item.appendChild(info);
    item.appendChild(del);
    container.appendChild(item);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  renderAdminList();

  const form = document.getElementById("upload-form");
  form.addEventListener("submit", e => {
    e.preventDefault();

    const service = document.getElementById("service-select").value;
    const fileInput = document.getElementById("file-input");
    const linkInput = document.getElementById("link-input").value.trim();

    const file = fileInput.files[0];

    if (!file && !linkInput) {
      alert("Upload a .txt file or paste a link.");
      return;
    }

    const files = loadFiles();

    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result;
        files.push({
          id: crypto.randomUUID(),
          service,
          name: file.name,
          url: null,
          data: dataUrl,
          uploadedAt: Date.now()
        });
        saveFiles(files);
        form.reset();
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
      form.reset();
      renderAdminList();
    }
  });
});
