const STORAGE_KEY = "cookie-generator-files";
const TUTORIAL_URL = "https://www.mediafire.com/file/ytibjf84ozeshhz/KuuzzibTutorialHowToDownload.mp4/file"; // <-- paste your tutorial link here

function loadFiles() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function formatDate(ts) {
  return new Date(ts).toLocaleString();
}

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
    netflix: "🎬 Netflix",
    crunchyroll: "🍥 Crunchyroll",
    primevideo: "📺 Prime Video",
    hbomax: "🎭 HBO Max",
    spotify: "🎵 Spotify",
    disneyplus: "🏰 Disney+"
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

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("year").textContent = new Date().getFullYear();

  const tut = document.getElementById("tutorial-link");
  if (TUTORIAL_URL) {
    tut.href = TUTORIAL_URL;
  } else {
    tut.href = "#";
    tut.title = "Tutorial link not set yet";
    tut.addEventListener("click", e => {
      e.preventDefault();
      alert("Tutorial link not set yet. 📖");
    });
  }

  renderCounts();

  document.querySelectorAll(".service-card").forEach(card => {
    card.addEventListener("click", () => {
      renderResults(card.dataset.service);
      document.getElementById("result-panel").scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  const popup = document.getElementById("tg-popup");
  if (!sessionStorage.getItem("tg-popup-seen")) {
    popup.classList.remove("hidden");
  }
  document.getElementById("popup-close").addEventListener("click", () => {
    popup.classList.add("hidden");
    sessionStorage.setItem("tg-popup-seen", "1");
  });
});
