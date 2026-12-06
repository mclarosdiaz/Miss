const TOTAL_CARDS = 30;
const CARDS_PER_PACK = 3;
const RARE_IDS = [5, 10, 15, 20, 25, 30]; // Tienen brillo extra
const STORAGE_KEY = "jk_album_v1";

// Editá los títulos de cada figurita si querés
const TITLES = Array.from({ length: TOTAL_CARDS }, (_, i) => `Figurita #${String(i + 1).padStart(2, "0")}`);

let state = JSON.parse(localStorage.getItem(STORAGE_KEY)) || { unlocked: [], lastOpenDate: null, firstDayBonus: true };
let currentPage = 0;

const todayStr = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD local
const saveState = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
const imgPath = (id) => `img/${String(id).padStart(2, "0")}.jpg`;

function canOpenPack() {
  if (state.unlocked.length >= TOTAL_CARDS) return false;
  return state.lastOpenDate !== todayStr() || state.firstDayBonus;
}

function render() {
  const count = state.unlocked.length;
  document.getElementById("progress-text").textContent = `${count} / ${TOTAL_CARDS} figuritas`;
  document.getElementById("progress-fill").style.width = `${(count / TOTAL_CARDS) * 100}%`;

  const btn = document.getElementById("open-btn");
  const pack = document.getElementById("pack-card");
  const timer = document.getElementById("timer-text");

  if (count >= TOTAL_CARDS) {
    btn.disabled = true;
    btn.textContent = "¡Álbum completo!";
    pack.classList.add("disabled");
    timer.textContent = "Ya juntaste todas las figuritas.";
    document.getElementById("final-reward").classList.remove("hidden");
  } else if (canOpenPack()) {
    btn.disabled = false;
    btn.textContent = state.firstDayBonus && state.lastOpenDate === todayStr() ? "Abrir sobre bonus" : "Abrir sobre";
    pack.classList.remove("disabled");
    timer.textContent = state.firstDayBonus ? "¡Tenés 2 sobres disponibles hoy!" : "Sobre diario listo para abrir";
  } else {
    btn.disabled = true;
    btn.textContent = "Sobre abierto hoy";
    pack.classList.add("disabled");
    timer.textContent = "Volvé mañana para abrir otro sobre.";
  }

  renderGrid();
}

function renderGrid() {
  const grid = document.getElementById("album-grid");
  grid.innerHTML = "";
  const start = currentPage * 10 + 1;

  for (let id = start; id < start + 10; id++) {
    const slot = document.createElement("div");
    const isUnlocked = state.unlocked.includes(id);
    slot.className = `slot ${isUnlocked ? "unlocked" : ""} ${RARE_IDS.includes(id) ? "rare" : ""}`;

    if (isUnlocked) {
      slot.innerHTML = `<img src="${imgPath(id)}" alt="${TITLES[id - 1]}">`;
      slot.onclick = () => openZoom(id);
    } else {
      slot.innerHTML = `<span>#${String(id).padStart(2, "0")}</span>`;
    }
    grid.appendChild(slot);
  }
}

function openPack() {
  if (!canOpenPack()) return;
  const pack = document.getElementById("pack-card");
  pack.classList.add("shake");

  const missing = [];
  for (let i = 1; i <= TOTAL_CARDS; i++) {
    if (!state.unlocked.includes(i)) missing.push(i);
  }

  // Mezcla y saca 3 sin repetir
  missing.sort(() => Math.random() - 0.5);
  const drawn = missing.slice(0, CARDS_PER_PACK);

  if (state.lastOpenDate === todayStr()) state.firstDayBonus = false;
  state.lastOpenDate = todayStr();
  state.unlocked.push(...drawn);
  saveState();

  setTimeout(() => {
    pack.classList.remove("shake");
    const container = document.getElementById("revealed-cards");
    container.innerHTML = drawn.map((id) => `<img src="${imgPath(id)}" alt="">`).join("");
    document.getElementById("reveal-modal").classList.remove("hidden");
    render();
  }, 450);
}

function openZoom(id) {
  document.getElementById("zoom-img").src = imgPath(id);
  document.getElementById("zoom-title").textContent = TITLES[id - 1];
  document.getElementById("zoom-modal").classList.remove("hidden");
}

document.getElementById("open-btn").onclick = openPack;
document.getElementById("close-reveal").onclick = () => document.getElementById("reveal-modal").classList.add("hidden");
document.getElementById("close-zoom").onclick = () => document.getElementById("zoom-modal").classList.add("hidden");

document.querySelectorAll(".tab").forEach((tab) => {
  tab.onclick = () => {
    document.querySelectorAll(".tab").forEach((t) => t.classList.remove("active"));
    tab.classList.add("active");
    currentPage = Number(tab.dataset.page);
    renderGrid();
  };
});

document.getElementById("export-btn").onclick = () => {
  prompt("Copiá este código para respaldar tu progreso:", btoa(JSON.stringify(state)));
};

document.getElementById("import-btn").onclick = () => {
  const code = prompt("Pegá tu código de progreso:");
  if (!code) return;
  try {
    state = JSON.parse(atob(code));
    saveState();
    render();
  } catch { alert("Código inválido."); }
};

render();