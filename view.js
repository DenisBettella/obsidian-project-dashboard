/**
 * Obsidian DataviewJS Project Dashboard
 * Uso nella nota:
 * ```dataviewjs
 * await dv.view("project-dashboard", { baseClientFolder: "Clients" });
 * ```
 */

const DEFAULT_CONFIG = {
  // Sorgente Dataview (es. '""' per tutto il vault, oppure '"Projects"')
  sourceQuery: '""',

  // Funzione filtro per identificare le note di progetto
  isProjectPage: (p) => p["pm-project"] === true || p.type === "project",

  // Cartella base in cui creare i nuovi progetti (e sottocartelle cliente)
  baseClientFolder: "Projects/Clients",

  // Filtri e vista predefiniti ("ALL" | "OPEN" | "in-progress" | "planning" | "on-hold" | "completed")
  defaultStatus: "OPEN",
  defaultLayout: "tile", // "tile" | "wide"

  // Mostra o nasconde il campo Branch Git sulle card e nella modale
  showGitBranch: true,

  // Localizzazione e formato data
  locale: "it",
  dateFormat: "dd/MM/yyyy",

  // Template sezioni per le nuove note progetto create dalla modale
  newProjectSections: ["Analisi", "Sviluppo", "Test e Rilascio"],

  // Configurazione stati
  statuses: {
    "in-progress": { label: "In corso",    color: "#eab308", bg: "rgba(234, 179, 8, 0.16)",   order: 1 },
    "planning":    { label: "Da iniziare", color: "#94a3b8", bg: "rgba(148, 163, 184, 0.16)", order: 2 },
    "on-hold":     { label: "In pausa",    color: "#f97316", bg: "rgba(249, 115, 22, 0.16)",  order: 3 },
    "completed":   { label: "Completato",  color: "#22c55e", bg: "rgba(34, 197, 94, 0.16)",   order: 4 }
  },

  // Configurazione priorità
  priorities: {
    "urgent": { label: "Urgente", icon: "🔥", order: 0 },
    "high":   { label: "Alta",    icon: "🔴", order: 1 },
    "medium": { label: "Media",   icon: "🟠", order: 2 },
    "low":    { label: "Bassa",   icon: "🔵", order: 3 }
  }
};

// Unisce DEFAULT_CONFIG con eventuali parametri passati a dv.view("...", { ... })
const userInput = (typeof input === "object" && input !== null) ? input : {};
const config = {
  ...DEFAULT_CONFIG,
  ...userInput,
  statuses: { ...DEFAULT_CONFIG.statuses, ...(userInput.statuses || {}) },
  priorities: { ...DEFAULT_CONFIG.priorities, ...(userInput.priorities || {}) }
};

dv.container.style.width = "100%";
const parentBlock = dv.container.closest(".block-language-dataviewjs");
if (parentBlock) parentBlock.style.width = "100%";

// Mantiene lo stato di espansione delle card anche quando Dataview aggiorna la vista
window._dotpmExpanded = window._dotpmExpanded || new Set();

let ObsidianMarkdownRenderer = null;
try {
  ObsidianMarkdownRenderer = require("obsidian")?.MarkdownRenderer ?? null;
} catch (e) {}

const pages = dv.pages(config.sourceQuery)
  .where(config.isProjectPage)
  .array();

const normalizeStatus = (raw) => {
  const s = String(raw ?? "").toLowerCase().trim();
  if (s === "active" || s === "in-progress") return "in-progress";
  if (s === "planning" || s === "todo" || s === "not-started") return "planning";
  if (s === "on-hold" || s === "paused") return "on-hold";
  if (s === "completed" || s === "done") return "completed";
  return "other";
};

const getClientLabel = (p) => {
  const c = p.customer ?? p.client;
  if (!c) return "";
  if (Array.isArray(c)) {
    return c.map(x => x?.display ?? x?.path?.split("/").pop()?.replace(/\.md$/, "") ?? String(x)).join(", ");
  }
  if (c.path) return c.display ?? c.path.split("/").pop().replace(/\.md$/, "");
  return String(c);
};

// Ordinamento base: Stato -> Priorità -> Cliente -> Nome progetto
pages.sort((a, b) => {
  const sa = config.statuses[normalizeStatus(a.status)]?.order ?? 99;
  const sb = config.statuses[normalizeStatus(b.status)]?.order ?? 99;
  if (sa !== sb) return sa - sb;

  const pa = config.priorities[String(a.priority ?? "").toLowerCase()]?.order ?? 99;
  const pb = config.priorities[String(b.priority ?? "").toLowerCase()]?.order ?? 99;
  if (pa !== pb) return pa - pb;

  const ca = (getClientLabel(a) || "zzz").toLowerCase();
  const cb = (getClientLabel(b) || "zzz").toLowerCase();
  if (ca !== cb) return ca.localeCompare(cb, config.locale, { sensitivity: "base" });

  return a.file.name.localeCompare(b.file.name, config.locale, { sensitivity: "base" });
});

const escapeHtml = (str) => String(str)
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;");

const prepareTaskMarkdown = (raw) => {
  return String(raw ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/\r?\n/g, "<br>\n");
};

const renderFallbackMarkdown = (raw) => {
  const normalized = String(raw ?? "").replace(/<br\s*\/?>/gi, "\n");
  const parts = normalized.split(/(`[^`]+`)/g);
  return parts.map(part => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
    }
    return escapeHtml(part)
      .replace(/\r?\n/g, "<br>")
      .replace(/\*\*\*(.+?)\*\*\*/g, "<strong><em>$1</em></strong>")
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/__(.+?)__/g, "<strong>$1</strong>")
      .replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, "<em>$1</em>")
      .replace(/(?<!_)_(?!_)(.+?)(?<!_)_(?!_)/g, "<em>$1</em>")
      .replace(/~~(.+?)~~/g, "<del>$1</del>")
      .replace(/==(.+?)==/g, "<mark>$1</mark>")
      .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, (_, target, alias) => `<a class="internal-link" data-href="${target}" href="${target}">${alias}</a>`)
      .replace(/\[\[([^\]]+)\]\]/g, (_, target) => `<a class="internal-link" data-href="${target}" href="${target}">${target}</a>`)
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, `<a href="$2" target="_blank" rel="noopener">$1</a>`);
  }).join("");
};

const formatClientHtml = (p) => {
  const c = p.customer ?? p.client;
  if (!c) return `<span class="dotpm-faint">Nessun cliente</span>`;
  if (c.path) {
    const label = c.display ?? c.path.split("/").pop().replace(/\.md$/, "");
    return `<a class="internal-link dotpm-client-link" data-href="${escapeHtml(c.path)}" href="${escapeHtml(c.path)}">${escapeHtml(label)}</a>`;
  }
  return `<span class="dotpm-client-text">${escapeHtml(getClientLabel(p))}</span>`;
};

const formatDue = (d) => {
  if (!d) return "";
  if (typeof d.toFormat === "function") {
    const overdue = d.startOf("day") < dv.date("today").startOf("day");
    return `<span class="dotpm-due ${overdue ? "is-overdue" : ""}">📅 ${d.toFormat(config.dateFormat)}</span>`;
  }
  return `<span class="dotpm-due">📅 ${escapeHtml(d)}</span>`;
};

const buildClientFolder = (customerName) => {
  const base = String(config.baseClientFolder ?? "").replace(/^\/+|\/+$/g, "");
  const clean = String(customerName ?? "")
    .trim()
    .replace(/^\[\[|\]\]$/g, "")
    .split("|")[0]
    .replace(/[\\/:*?"<>|]/g, "-")
    .trim();
  if (!base) return clean;
  return clean ? `${base}/${clean}` : base;
};

const uniqueClients = [...new Set(pages.map(getClientLabel).filter(Boolean))]
  .sort((a, b) => a.localeCompare(b, config.locale, { sensitivity: "base" }));

const state = {
  search: "",
  client: "ALL",
  status: config.defaultStatus,
  layout: window.localStorage?.getItem("dotpm-layout-mode") || config.defaultLayout
};

const statusFilters = [
  { id: "ALL",         label: "Tutti" },
  { id: "OPEN",        label: "Solo attivi" },
  { id: "in-progress", label: config.statuses["in-progress"]?.label || "In corso" },
  { id: "planning",    label: config.statuses["planning"]?.label || "Da iniziare" },
  { id: "on-hold",     label: config.statuses["on-hold"]?.label || "In pausa" },
  { id: "completed",   label: config.statuses["completed"]?.label || "Completati" }
];

const shellHtml = `
<div class="plancia-dotpm">
  <div class="dotpm-fixed-header">
    <div class="dotpm-filter-panel">
      <div class="dotpm-filter-row">
        <span class="dotpm-filter-label">Stato</span>
        ${statusFilters.map(f => `<button type="button" class="dotpm-pill ${f.id === state.status ? "active" : ""}" data-status="${f.id}">${escapeHtml(f.label)}</button>`).join("")}
        <button type="button" class="dotpm-new-btn" title="Crea una nuova nota progetto">+ Nuovo Progetto</button>
      </div>

      <div class="dotpm-filter-row">
        <span class="dotpm-filter-label">Filtra</span>
        <select class="dotpm-client-select">
          <option value="ALL">Tutti i clienti (${uniqueClients.length})</option>
          <option value="NONE">— Senza cliente —</option>
          ${uniqueClients.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("")}
        </select>

        <input type="text" class="dotpm-search-input" placeholder="Cerca progetto, titolo o task..." />
        <button type="button" class="dotpm-reset-btn" title="Azzera filtri">Reset</button>
      </div>
    </div>

    <div class="dotpm-kpi-area"></div>

    <div class="dotpm-cards-toolbar">
      <div class="dotpm-cards-count"></div>
      <div class="dotpm-layout-group" title="Cambia visualizzazione schede">
        <button type="button" class="dotpm-layout-btn ${state.layout === "wide" ? "active" : ""}" data-layout="wide">↔ 100%</button>
        <button type="button" class="dotpm-layout-btn ${state.layout === "tile" ? "active" : ""}" data-layout="tile">▦ Tile</button>
      </div>
    </div>
  </div>

  <div class="dotpm-grid-area"></div>

  <div class="dotpm-modal-backdrop">
    <form class="dotpm-modal-card">
      <div class="dotpm-modal-header">
        <div class="dotpm-modal-title">Nuovo Progetto</div>
        <button type="button" class="dotpm-modal-close">✕</button>
      </div>

      <div class="dotpm-field">
        <label>Nome Progetto *</label>
        <input type="text" class="dotpm-inp-name" placeholder="Es. Portale Clienti" required />
      </div>

      <div class="dotpm-modal-grid-2">
        <div class="dotpm-field">
          <label>Customer</label>
          <input type="text" class="dotpm-inp-customer" list="dotpm-customers-datalist" placeholder="Seleziona o scrivi cliente" />
          <datalist id="dotpm-customers-datalist">
            ${uniqueClients.map(c => `<option value="${escapeHtml(c)}"></option>`).join("")}
          </datalist>
        </div>

        <div class="dotpm-field">
          <label>Status</label>
          <select class="dotpm-inp-status">
            <option value="in-progress" selected>in-progress (${escapeHtml(config.statuses["in-progress"]?.label || "In corso")})</option>
            <option value="planning">planning (${escapeHtml(config.statuses["planning"]?.label || "Da iniziare")})</option>
            <option value="on-hold">on-hold (${escapeHtml(config.statuses["on-hold"]?.label || "In pausa")})</option>
            <option value="completed">completed (${escapeHtml(config.statuses["completed"]?.label || "Completato")})</option>
          </select>
        </div>
      </div>

      <div class="dotpm-modal-grid-2">
        ${config.showGitBranch ? `
        <div class="dotpm-field">
          <label>Branch Git</label>
          <input type="text" class="dotpm-inp-branch" placeholder="Es. feature/portale-clienti" />
        </div>` : ""}

        <div class="dotpm-field" ${!config.showGitBranch ? 'style="grid-column: 1 / -1;"' : ""}>
          <label>Cartella di destinazione</label>
          <input type="text" class="dotpm-inp-folder" value="${escapeHtml(config.baseClientFolder)}" placeholder="Cartella/Cliente" />
        </div>
      </div>

      <div class="dotpm-modal-error"></div>

      <div class="dotpm-modal-actions">
        <button type="button" class="dotpm-modal-cancel">Annulla</button>
        <button type="submit" class="dotpm-modal-submit">Crea e Apri Nota</button>
      </div>
    </form>
  </div>
</div>
`;

dv.container.innerHTML = shellHtml;

const planciaEl = dv.container.querySelector(".plancia-dotpm");
const kpiArea = dv.container.querySelector(".dotpm-kpi-area");
const cardsCountEl = dv.container.querySelector(".dotpm-cards-count");
const gridArea = dv.container.querySelector(".dotpm-grid-area");
const searchInput = dv.container.querySelector(".dotpm-search-input");
const clientSelect = dv.container.querySelector(".dotpm-client-select");
const resetBtn = dv.container.querySelector(".dotpm-reset-btn");
const pillBtns = dv.container.querySelectorAll(".dotpm-pill");
const layoutBtns = dv.container.querySelectorAll(".dotpm-layout-btn");

const newProjBtn = dv.container.querySelector(".dotpm-new-btn");
const modalBackdrop = dv.container.querySelector(".dotpm-modal-backdrop");
const modalForm = dv.container.querySelector(".dotpm-modal-card");
const modalCloseBtn = dv.container.querySelector(".dotpm-modal-close");
const modalCancelBtn = dv.container.querySelector(".dotpm-modal-cancel");
const modalErrorEl = dv.container.querySelector(".dotpm-modal-error");
const inpName = dv.container.querySelector(".dotpm-inp-name");
const inpCustomer = dv.container.querySelector(".dotpm-inp-customer");
const inpStatus = dv.container.querySelector(".dotpm-inp-status");
const inpBranch = dv.container.querySelector(".dotpm-inp-branch");
const inpFolder = dv.container.querySelector(".dotpm-inp-folder");

let branchManuallyEdited = false;
let folderManuallyEdited = false;

const slugifyBranch = (txt) => txt
  .toLowerCase()
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "");

inpName.addEventListener("input", () => {
  if (inpBranch && !branchManuallyEdited) {
    const slug = slugifyBranch(inpName.value);
    inpBranch.value = slug ? `feature/${slug}` : "";
  }
});

inpCustomer.addEventListener("input", () => {
  if (!folderManuallyEdited) {
    inpFolder.value = buildClientFolder(inpCustomer.value);
  }
});

inpCustomer.addEventListener("change", () => {
  if (!folderManuallyEdited) {
    inpFolder.value = buildClientFolder(inpCustomer.value);
  }
});

if (inpBranch) {
  inpBranch.addEventListener("input", () => {
    branchManuallyEdited = inpBranch.value.trim().length > 0;
  });
}

inpFolder.addEventListener("input", () => {
  folderManuallyEdited = true;
});

const openNewProjectModal = () => {
  branchManuallyEdited = false;
  folderManuallyEdited = false;
  const preselectedClient = state.client !== "ALL" && state.client !== "NONE" ? state.client : "";

  inpName.value = "";
  inpCustomer.value = preselectedClient;
  inpStatus.value = "in-progress";
  if (inpBranch) inpBranch.value = "";
  inpFolder.value = buildClientFolder(preselectedClient);
  modalErrorEl.style.display = "none";
  modalBackdrop.classList.add("open");
  setTimeout(() => inpName.focus(), 30);
};

const closeNewProjectModal = () => {
  modalBackdrop.classList.remove("open");
};

newProjBtn.addEventListener("click", openNewProjectModal);
modalCloseBtn.addEventListener("click", closeNewProjectModal);
modalCancelBtn.addEventListener("click", closeNewProjectModal);
modalBackdrop.addEventListener("click", (e) => {
  if (e.target === modalBackdrop) closeNewProjectModal();
});

modalForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  modalErrorEl.style.display = "none";

  const rawTitle = inpName.value.trim();
  if (!rawTitle) return;

  const safeTitle = rawTitle.replace(/[\\/:*?"<>|]/g, "-");
  const folder = inpFolder.value.trim().replace(/^\/+|\/+$/g, "");
  const customer = inpCustomer.value.trim();
  const status = inpStatus.value;
  const branch = inpBranch ? inpBranch.value.trim() : "";

  const filePath = folder ? `${folder}/${safeTitle}.md` : `${safeTitle}.md`;

  if (app.vault.getAbstractFileByPath(filePath)) {
    modalErrorEl.textContent = `Esiste già una nota chiamata "${safeTitle}" in questa cartella.`;
    modalErrorEl.style.display = "block";
    return;
  }

  if (folder && !app.vault.getAbstractFileByPath(folder)) {
    await app.vault.createFolder(folder);
  }

  const yamlLines = [
    "---",
    "type: project",
    `status: ${status}`,
    `customer: ${customer ? `"${customer.replace(/"/g, '\\"')}"` : ""}`
  ];

  if (config.showGitBranch) {
    yamlLines.push(`branch: ${branch ? `"${branch.replace(/"/g, '\\"')}"` : ""}`);
  }

  yamlLines.push("---", "");

  for (const section of config.newProjectSections) {
    yamlLines.push(`## ${section}`, "- [ ] ", "");
  }

  const createdFile = await app.vault.create(filePath, yamlLines.join("\n"));
  closeNewProjectModal();
  await app.workspace.getLeaf(false).openFile(createdFile);
});

const syncViewportHeight = () => {
  const scroller = planciaEl.closest(".markdown-preview-view, .cm-scroller") || planciaEl.closest(".view-content");
  if (!scroller) return;

  const scrollerRect = scroller.getBoundingClientRect();
  const planciaRect = planciaEl.getBoundingClientRect();
  if (scrollerRect.height <= 0) return;

  const topOffset = Math.max(0, planciaRect.top - scrollerRect.top);
  const available = Math.floor(scroller.clientHeight - topOffset - 12);

  if (available >= 340) {
    planciaEl.style.height = `${available}px`;
  } else {
    planciaEl.style.height = `${Math.max(420, Math.floor(scroller.clientHeight - 16))}px`;
  }
};

let boundScroller = null;
const bindLayoutObservers = () => {
  syncViewportHeight();
  const scroller = planciaEl.closest(".markdown-preview-view, .cm-scroller") || planciaEl.closest(".view-content");
  if (!scroller || scroller === boundScroller) return;
  boundScroller = scroller;

  if (typeof ResizeObserver !== "undefined") {
    const ro = new ResizeObserver(() => syncViewportHeight());
    ro.observe(scroller);
    dv.component?.register?.(() => ro.disconnect());
  }

  const onOuterScroll = () => syncViewportHeight();
  scroller.addEventListener("scroll", onOuterScroll, { passive: true });
  dv.component?.register?.(() => scroller.removeEventListener("scroll", onOuterScroll));
};

const render = () => {
  const query = state.search.trim().toLowerCase();
  const isTile = state.layout === "tile";

  const filtered = pages.filter(p => {
    const normSt = normalizeStatus(p.status);
    if (state.status === "OPEN" && (normSt === "completed" || normSt === "on-hold")) return false;
    if (state.status !== "ALL" && state.status !== "OPEN" && normSt !== state.status) return false;

    const cLabel = getClientLabel(p);
    if (state.client === "NONE" && cLabel !== "") return false;
    if (state.client !== "ALL" && state.client !== "NONE" && cLabel !== state.client) return false;

    if (query) {
      const inName = p.file.name.toLowerCase().includes(query);
      const inClient = cLabel.toLowerCase().includes(query);
      const inBranch = String(p.branch ?? "").toLowerCase().includes(query);
      const tasksArr = p.file.tasks ? p.file.tasks.array() : [];
      const inTasks = tasksArr.some(t => {
        const sec = (t.section?.subpath ?? t.header?.subpath ?? "").toLowerCase();
        return t.text.toLowerCase().includes(query) || sec.includes(query);
      });
      if (!inName && !inClient && !inBranch && !inTasks) return false;
    }

    return true;
  });

  const enriched = filtered.map(p => {
    const allTasks = p.file.tasks ? p.file.tasks.array() : [];
    const total = allTasks.length;
    const done = allTasks.filter(t => Boolean(t.completed)).length;
    const remainingTasks = allTasks.filter(t => !t.completed);
    return { page: p, allTasks, total, done, remainingTasks };
  });

  let activeProjects = 0;
  let totTasks = 0;
  let doneTasks = 0;

  enriched.forEach(item => {
    const normSt = normalizeStatus(item.page.status);
    if (normSt !== "completed" && normSt !== "on-hold") activeProjects++;
    totTasks += item.total;
    doneTasks += item.done;
  });

  const openTasks = totTasks - doneTasks;
  const rawPct = totTasks > 0 ? (doneTasks / totTasks) * 100 : 0;
  const globalPct = rawPct > 0 && rawPct < 1 ? Number(rawPct.toFixed(1)) : Math.round(rawPct);

  kpiArea.innerHTML = `
  <div class="dotpm-kpi-grid">
    <div class="dotpm-kpi-card">
      <div class="dotpm-kpi-label">Progetti Visibili</div>
      <div class="dotpm-kpi-value">${activeProjects} <span class="dotpm-kpi-sub">attivi / ${filtered.length}</span></div>
    </div>
    <div class="dotpm-kpi-card">
      <div class="dotpm-kpi-label">Attività Aperte</div>
      <div class="dotpm-kpi-value is-warning">${openTasks}</div>
    </div>
    <div class="dotpm-kpi-card">
      <div class="dotpm-kpi-label">Completate</div>
      <div class="dotpm-kpi-value is-success">${doneTasks} <span class="dotpm-kpi-sub">/ ${totTasks}</span></div>
    </div>
    <div class="dotpm-kpi-card">
      <div class="dotpm-kpi-label">Avanzamento</div>
      <div class="dotpm-kpi-value">${globalPct}%</div>
      <div class="dotpm-progress-track is-thin">
        <div class="dotpm-progress-fill" style="width:${globalPct}%;"></div>
      </div>
    </div>
  </div>`;

  cardsCountEl.textContent = enriched.length === 1
    ? "1 progetto"
    : `${enriched.length} progetti`;

  if (enriched.length === 0) {
    gridArea.innerHTML = `<div class="dotpm-empty-state">Nessun progetto corrisponde ai filtri selezionati.</div>`;
    return;
  }

  const pendingRenderQueue = [];

  const cardsHtml = enriched.map(({ page: p, total, done, remainingTasks }) => {
    const pct = total > 0 ? Math.round((done / total) * 100) : 0;

    const normSt = normalizeStatus(p.status);
    const stInfo = config.statuses[normSt] ?? { label: p.status || "Senza stato", color: "var(--text-muted)", bg: "var(--background-modifier-hover)" };

    const prKey = String(p.priority ?? "").toLowerCase();
    const prInfo = config.priorities[prKey];
    const prBadge = prInfo ? `<span class="dotpm-priority-badge" title="Priorità: ${escapeHtml(prInfo.label)}">${prInfo.icon}</span>` : "";

    const clientHtml = formatClientHtml(p);
    const dueHtml = formatDue(p.due ?? p["due-date"] ?? p.due_date ?? p.deadline);
    const branchStr = config.showGitBranch ? String(p.branch ?? "").trim() : "";
    const branchHtml = branchStr
      ? `<span class="dotpm-branch-badge">⎇ ${escapeHtml(branchStr)}</span>`
      : "";
    const isComplete = pct === 100 && total > 0;

    const isExpanded = window._dotpmExpanded.has(p.file.path);
    const pathAttr = escapeHtml(p.file.path);

    let footerSectionHtml = "";
    if (remainingTasks.length > 0) {
      const countText = remainingTasks.length === 1
        ? `<strong>1</strong> attività rimanente`
        : `<strong>${remainingTasks.length}</strong> attività rimanenti`;

      const triggerLabel = isExpanded
        ? `<span class="dotpm-trigger-title">Attività rimanenti (${remainingTasks.length})</span>`
        : `<span class="dotpm-trigger-count">${countText}</span>`;

      const rightHint = isExpanded
        ? `<span class="dotpm-trigger-hint">▴ Chiudi</span>`
        : `<span class="dotpm-trigger-hint is-accent">▾ Mostra</span>`;

      let listHtml = "";
      if (isExpanded) {
        let lastSection = null;
        const groupedItems = remainingTasks.map(t => {
          const sec = (t.section?.subpath ?? t.header?.subpath ?? "").trim();
          let headerHtml = "";

          if (sec && sec !== lastSection) {
            lastSection = sec;
            const secHref = `${pathAttr}#${escapeHtml(sec)}`;
            headerHtml = `
              <div class="dotpm-section-header">
                <a class="internal-link" data-href="${secHref}" href="${secHref}">📑 ${escapeHtml(sec)}</a>
              </div>`;
          } else if (!sec && lastSection !== "") {
            lastSection = "";
          }

          const renderId = `dotpm-md-${pendingRenderQueue.length}`;
          pendingRenderQueue.push({
            id: renderId,
            markdown: prepareTaskMarkdown(t.text),
            sourcePath: p.file.path
          });

          const isSub = t.parent != null;
          return `${headerHtml}
          <div class="dotpm-task-row ${isSub ? "is-subtask" : ""}">
            <input type="checkbox" class="dotpm-task-check" data-path="${pathAttr}" data-line="${t.line}" />
            <div id="${renderId}" class="dotpm-task-text">${renderFallbackMarkdown(t.text)}</div>
          </div>`;
        }).join("");

        listHtml = `<div class="dotpm-task-list">${groupedItems}</div>`;
      }

      footerSectionHtml = `
        <div class="dotpm-footer-box dotpm-expand-trigger" data-toggle-path="${pathAttr}" title="${isExpanded ? "Comprimi elenco attività" : "Espandi per vedere tutte le attività rimanenti"}">
          ${triggerLabel}
          ${rightHint}
        </div>
        ${listHtml}
      `;
    } else {
      footerSectionHtml = `
        <div class="dotpm-footer-box dotpm-static-footer">
          ${total > 0
            ? `<span class="dotpm-all-done">✓ Tutte le attività completate</span>`
            : `<span class="dotpm-faint">Nessuna attività in elenco</span>`}
        </div>
      `;
    }

    return `
    <div class="dotpm-card ${isTile ? "is-tile" : "is-wide"}">
      <div>
        <div class="dotpm-card-top">
          <div class="dotpm-card-client">${clientHtml}</div>
          <div class="dotpm-card-badges">
            ${prBadge}
            <span class="dotpm-status-badge" style="color:${stInfo.color}; background:${stInfo.bg};">
              ${escapeHtml(stInfo.label)}
            </span>
          </div>
        </div>
        <div class="dotpm-card-title">
          <a class="internal-link" data-href="${pathAttr}" href="${pathAttr}">${escapeHtml(p.file.name)}</a>
        </div>
        ${(dueHtml || branchHtml) ? `<div class="dotpm-card-meta">${branchHtml}${dueHtml}</div>` : ""}
      </div>

      <div>
        <div class="dotpm-card-progress-meta">
          <span class="dotpm-muted">${done} / ${total} task</span>
          <span class="dotpm-bold">${pct}%</span>
        </div>
        <div class="dotpm-progress-track">
          <div class="dotpm-progress-fill ${isComplete ? "is-complete" : ""}" style="width:${pct}%;"></div>
        </div>
        ${footerSectionHtml}
      </div>
    </div>`;
  }).join("");

  gridArea.innerHTML = `<div class="dotpm-cards-grid ${isTile ? "is-tile" : "is-wide"}">${cardsHtml}</div>`;

  if (ObsidianMarkdownRenderer && pendingRenderQueue.length > 0) {
    pendingRenderQueue.forEach(item => {
      const targetEl = gridArea.querySelector(`#${item.id}`);
      if (!targetEl) return;
      targetEl.innerHTML = "";
      if (typeof ObsidianMarkdownRenderer.render === "function") {
        ObsidianMarkdownRenderer.render(app, item.markdown, targetEl, item.sourcePath, dv.component);
      } else if (typeof ObsidianMarkdownRenderer.renderMarkdown === "function") {
        ObsidianMarkdownRenderer.renderMarkdown(item.markdown, targetEl, item.sourcePath, dv.component);
      }
    });
  }

  requestAnimationFrame(bindLayoutObservers);
};

gridArea.addEventListener("click", (e) => {
  const trigger = e.target.closest(".dotpm-expand-trigger");
  if (!trigger) return;
  const path = trigger.dataset.togglePath;
  if (!path) return;

  if (window._dotpmExpanded.has(path)) {
    window._dotpmExpanded.delete(path);
  } else {
    window._dotpmExpanded.add(path);
  }
  render();
});

gridArea.addEventListener("change", async (e) => {
  const cb = e.target.closest(".dotpm-task-check");
  if (!cb) return;
  const path = cb.dataset.path;
  const line = Number(cb.dataset.line);
  const file = app.vault.getAbstractFileByPath(path);
  if (!file || Number.isNaN(line)) return;

  await app.vault.process(file, (content) => {
    const lines = content.split("\n");
    if (lines[line] !== undefined) {
      lines[line] = lines[line].replace(/^(\s*[-*+]\s*\[)\s(\])/, "$1x$2");
    }
    return lines.join("\n");
  });
});

layoutBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    state.layout = btn.dataset.layout;
    try { window.localStorage?.setItem("dotpm-layout-mode", state.layout); } catch (e) {}
    layoutBtns.forEach(b => b.classList.toggle("active", b === btn));
    render();
  });
});

pillBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    state.status = btn.dataset.status;
    pillBtns.forEach(b => b.classList.toggle("active", b === btn));
    render();
  });
});

clientSelect.addEventListener("change", () => {
  state.client = clientSelect.value;
  render();
});

searchInput.addEventListener("input", () => {
  state.search = searchInput.value;
  render();
});

resetBtn.addEventListener("click", () => {
  state.search = "";
  state.client = "ALL";
  state.status = config.defaultStatus;
  searchInput.value = "";
  clientSelect.value = "ALL";
  pillBtns.forEach(b => b.classList.toggle("active", b.dataset.status === config.defaultStatus));
  render();
});

render();
setTimeout(bindLayoutObservers, 120);
