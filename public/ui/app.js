(() => {
  const storage = {
    get(key, fallback = "") {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    },
    set(key, value) {
      localStorage.setItem(key, value);
    },
  };

  const state = {
    apiBaseUrl: storage.get("apiBaseUrl", "http://localhost:3000"),
    token: storage.get("jwtToken", ""),
    apiKey: storage.get("apiKey", ""),
    onboardingComplete: storage.get("onboardingComplete", "0") === "1",
    selectedApps: [],
    catalog: [
      { id: "gong", name: "Gong", desc: "Call intelligence", icon: "G", chip: "chip--gong" },
      { id: "salesforce", name: "Salesforce", desc: "CRM", icon: "S", chip: "chip--sf" },
      { id: "apollo", name: "Apollo.io", desc: "Prospecting", icon: "A", chip: "chip--apollo" },
      { id: "hubspot", name: "HubSpot", desc: "CRM", icon: "H" },
      { id: "pipedrive", name: "Pipedrive", desc: "CRM", icon: "P" },
      { id: "slack", name: "Slack", desc: "Messaging", icon: "S" },
    ],
    nodes: new Map(),
    links: [],
    linkMode: false,
    linkSourceId: null,
    selectedNodeId: null,
    workflowEmpty: storage.get("workflowEmpty", "0") === "1",
    companyName: storage.get("companyName", ""),
    tempLink: null,
  };

  const el = (id) => document.getElementById(id);
  const overlay = el("onboarding");
  const wizardMessage = el("wizardMessage");
  const apiBaseInput = el("apiBaseUrl");
  const currentUserName = el("currentUserName");
  const currentUserEmail = el("currentUserEmail");
  const logoutBtn = el("logoutBtn");
  const companyNameLabel = el("companyNameLabel");
  const adminDbBtn = el("adminDbBtn");
  const adminDbOverlay = el("adminDbOverlay");
  const adminDbClose = el("adminDbClose");
  const adminDbRefresh = el("adminDbRefresh");
  const adminDbContent = el("adminDbContent");
  const adminCompanyName = el("adminCompanyName");
  const adminCompanyEmail = el("adminCompanyEmail");
  const adminCompanyPassword = el("adminCompanyPassword");
  const adminCreateCompany = el("adminCreateCompany");
  const adminCreateCompanyResult = el("adminCreateCompanyResult");
  const adminResetConfirm = el("adminResetConfirm");
  const adminResetBtn = el("adminResetBtn");
  const adminResetResult = el("adminResetResult");
  const n8nWebhookUrlInput = el("n8nWebhookUrl");
  const testN8nBtn = el("testN8nBtn");

  const steps = [3, 4, 5];
  let current = 3;

  const stepEls = overlay ? [...overlay.querySelectorAll(".wizardstep")] : [];
  const stepperEls = overlay ? [...overlay.querySelectorAll(".stepper__step")] : [];

  function setMessage(text, isError = false) {
    if (!wizardMessage) return;
    wizardMessage.textContent = text;
    wizardMessage.style.color = isError ? "var(--warn)" : "var(--muted)";
  }

  function setApiBaseUrl(value) {
    state.apiBaseUrl = value || "http://localhost:3000";
    storage.set("apiBaseUrl", state.apiBaseUrl);
  }

  function show(step) {
    current = step;
    stepEls.forEach((s) => s.classList.toggle("is-visible", Number(s.dataset.step) === step));
    stepperEls.forEach((s) => s.classList.toggle("is-active", Number(s.dataset.step) === step));
  }

  function hideOnboarding() {
    if (!overlay) return;
    overlay.style.display = "none";
    storage.set("onboardingComplete", "1");
    state.onboardingComplete = true;
  }

  function showOnboarding(step = 4) {
    if (!overlay) return;
    overlay.style.display = "grid";
    storage.set("onboardingComplete", "0");
    state.onboardingComplete = false;
    show(step);
  }

  function authHeaders() {
    if (state.token) {
      return { Authorization: `Bearer ${state.token}` };
    }
    if (state.apiKey) {
      return { "X-API-Key": state.apiKey };
    }
    return {};
  }

  async function apiFetch(path, options = {}) {
    const url = `${state.apiBaseUrl}${path}`;
    const headers = {
      "Content-Type": "application/json",
      ...authHeaders(),
      ...(options.headers || {}),
    };
    const response = await fetch(url, { ...options, headers });
    const text = await response.text();
    let data = text;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (err) {
      // keep raw text
    }
    if (!response.ok) {
      const error = data && data.message ? data.message : text;
      throw new Error(error || `HTTP ${response.status}`);
    }
    return data;
  }

  async function runSetup() {
    const body = {
      companyName: el("companyName").value.trim(),
      email: el("adminEmail").value.trim(),
      password: el("adminPassword").value,
    };
    if (!body.companyName && (!body.email || !body.password)) {
      setMessage("Renseigne tous les champs du setup.", true);
      return false;
    }
    if (body.companyName && (!body.email || !body.password)) {
      return createCompanyOnly();
    }
    setMessage("Creation du compte en cours...");
    let data;
    try {
      data = await apiFetch("/auth/setup", {
        method: "POST",
        body: JSON.stringify(body),
        headers: { Authorization: "" },
      });
    } catch (err) {
      const message = err.message || "";
      if (message.includes("déjà configurée") || message.includes("deja configuree")) {
        setMessage("Application deja configuree. Connecte-toi.", true);
        show(4);
        return false;
      }
      throw err;
    }
    if (data && data.apiKey) {
      state.apiKey = data.apiKey;
      storage.set("apiKey", data.apiKey);
      el("setupApiKey").value = data.apiKey;
    }
    resetWorkflowEmpty();
    setMessage("Setup termine.");
    return true;
  }

  async function runLogin() {
    const body = {
      email: el("loginEmail").value.trim(),
      password: el("loginPassword").value,
    };
    if (!body.email || !body.password) {
      setMessage("Renseigne email et mot de passe.", true);
      return false;
    }
    setMessage("Connexion en cours...");
    const data = await apiFetch("/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
      headers: { Authorization: "" },
    });
    const token = data && data.accessToken ? data.accessToken : "";
    state.token = token;
    storage.set("jwtToken", token);
    await loadCurrentUser();
    setMessage("JWT enregistre.");
    return true;
  }

  async function loadCurrentUser() {
    if (!state.token) {
      setUserDisplay(null);
      return;
    }
    try {
      const data = await apiFetch("/auth/me", { method: "POST" });
      setUserDisplay(data);
      if (data && data.companyId) {
        const lastCompanyId = storage.get("lastCompanyId", "");
        if (lastCompanyId && lastCompanyId !== data.companyId) {
          state.workflowEmpty = true;
          storage.set("workflowEmpty", "1");
          resetWorkflowEmpty();
        }
        storage.set("lastCompanyId", data.companyId);
      }
    } catch (err) {
      setUserDisplay(null);
    }
  }

  function setUserDisplay(user) {
    if (!currentUserName || !currentUserEmail) return;
    if (!user) {
      currentUserName.textContent = "Non connecte";
      currentUserEmail.textContent = "—";
      if (companyNameLabel) {
        companyNameLabel.textContent = state.companyName || "—";
      }
      return;
    }
    const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
    currentUserName.textContent = name || "Utilisateur";
    currentUserEmail.textContent = user.email || "—";
    if (companyNameLabel) {
      const label = user.companyName || "—";
      companyNameLabel.textContent = label;
      state.companyName = label;
      storage.set("companyName", label);
    }
  }

  function logout() {
    state.token = "";
    storage.set("jwtToken", "");
    setUserDisplay(null);
    showOnboarding(4);
  }

  function clearLocalState() {
    const keys = [
      "jwtToken",
      "apiKey",
      "selectedApps",
      "onboardingComplete",
      "workflowEmpty",
      "lastCompanyId",
      "companyName",
    ];
    keys.forEach((key) => localStorage.removeItem(key));
    state.token = "";
    state.apiKey = "";
    state.selectedApps = [];
    state.workflowEmpty = true;
    state.companyName = "";
    setUserDisplay(null);
  }

  async function loadDbInfo() {
    if (!adminDbContent) return;
    if (!state.token) {
      adminDbContent.textContent = "Connecte-toi pour acceder aux infos DB.";
      return;
    }
    adminDbContent.textContent = "Chargement...";
    try {
      const data = await apiFetch("/admin/db-info", { method: "GET" });
      adminDbContent.textContent = JSON.stringify(data, null, 2);
    } catch (err) {
      adminDbContent.textContent = `Erreur: ${err.message}`;
    }
  }

  function openDbOverlay() {
    if (!adminDbOverlay) return;
    adminDbOverlay.style.display = "grid";
    loadDbInfo();
  }

  function closeDbOverlay() {
    if (!adminDbOverlay) return;
    adminDbOverlay.style.display = "none";
  }

  async function createCompanyFromAdmin() {
    if (!adminCreateCompanyResult) return;
    if (!state.token) {
      adminCreateCompanyResult.textContent = "Connecte-toi pour creer une societe.";
      return;
    }
    const companyName = adminCompanyName?.value.trim() || "";
    const email = adminCompanyEmail?.value.trim() || "";
    const password = adminCompanyPassword?.value || "";
    if (!companyName || !email || !password) {
      adminCreateCompanyResult.textContent = "Renseigne tous les champs.";
      return;
    }
    adminCreateCompanyResult.textContent = "Creation en cours...";
    try {
      const data = await apiFetch("/admin/companies", {
        method: "POST",
        body: JSON.stringify({ companyName, email, password }),
      });
      adminCreateCompanyResult.textContent = JSON.stringify(data, null, 2);
      await loadDbInfo();
    } catch (err) {
      adminCreateCompanyResult.textContent = `Erreur: ${err.message}`;
    }
  }

  async function resetDatabase() {
    if (!adminResetResult) return;
    if (!state.token) {
      adminResetResult.textContent = "Connecte-toi pour reset la base.";
      return;
    }
    const confirm = adminResetConfirm?.value.trim() || "";
    adminResetResult.textContent = "Reset en cours...";
    try {
      const data = await apiFetch("/admin/db-reset", {
        method: "POST",
        body: JSON.stringify({ confirm }),
      });
      adminResetResult.textContent = JSON.stringify(data, null, 2);
      clearLocalState();
      showOnboarding(3);
    } catch (err) {
      adminResetResult.textContent = `Erreur: ${err.message}`;
    }
  }

  async function createApiKey() {
    const name = "n8n ui";
    if (!state.token) {
      setMessage("Connecte-toi avant de creer une API key.", true);
      return false;
    }
    setMessage("Creation de la cle en cours...");
    const data = await apiFetch("/auth/api-keys", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    if (data && data.secret) {
      state.apiKey = data.secret;
      storage.set("apiKey", data.secret);
      el("n8nApiKey").value = data.secret;
    }
    setMessage("API key cree.");
    return true;
  }

  async function createCompanyOnly() {
    const companyName = el("companyName").value.trim();
    if (!companyName) {
      setMessage("Renseigne le nom de la societe.", true);
      return false;
    }
    setMessage("Creation de la societe...");
    const data = await apiFetch("/auth/companies", {
      method: "POST",
      body: JSON.stringify({ companyName }),
      headers: { Authorization: "" },
    });
    if (data && data.apiKey) {
      state.apiKey = data.apiKey;
      storage.set("apiKey", data.apiKey);
      el("setupApiKey").value = data.apiKey;
    }
    if (data && data.companyName) {
      state.companyName = data.companyName;
      storage.set("companyName", data.companyName);
      if (companyNameLabel) {
        companyNameLabel.textContent = data.companyName;
      }
    }
    resetWorkflowEmpty();
    hideOnboarding();
    setMessage("Societe creee.");
    return true;
  }

  function loadSelection() {
    const raw = storage.get("selectedApps", "[]");
    try {
      state.selectedApps = JSON.parse(raw);
    } catch (err) {
      state.selectedApps = [];
    }
  }

  function saveSelection() {
    storage.set("selectedApps", JSON.stringify(state.selectedApps));
  }

  function renderCatalog() {
    const container = el("appCatalogResults");
    if (!container) return;
    const search = el("appSearch").value.trim().toLowerCase();
    container.innerHTML = "";
    const items = state.catalog.filter((app) => {
      if (!search) return true;
      return app.name.toLowerCase().includes(search);
    });
    if (!items.length) {
      container.innerHTML = `<div class="muted">Aucun resultat</div>`;
      return;
    }
    items.forEach((app) => {
      const selected = state.selectedApps.includes(app.id);
      const card = document.createElement("div");
      card.className = "appcard";
      card.innerHTML = `
        <div class="appcard__icon ${app.id === "gong" ? "appcard__icon--gong" : ""}${app.id === "salesforce" ? " appcard__icon--sf" : ""}${app.id === "apollo" ? " appcard__icon--apollo" : ""}">${app.icon}</div>
        <div class="appcard__meta">
          <div class="appcard__name">${app.name}</div>
          <div class="appcard__desc">${app.desc}</div>
        </div>
        <button class="btn btn--small" type="button" data-app="${app.id}">
          ${selected ? "Retirer" : "Ajouter"}
        </button>
      `;
      container.appendChild(card);
    });
    container.querySelectorAll("button[data-app]").forEach((btn) => {
      btn.addEventListener("click", (event) => {
        const appId = event.currentTarget.getAttribute("data-app");
        toggleSelection(appId);
      });
    });
  }

  function renderChips() {
    const chips = el("selectedChips");
    if (!chips) return;
    chips.innerHTML = "";
    if (!state.selectedApps.length) {
      chips.innerHTML = `<span class="muted">Aucune app</span>`;
      return;
    }
    state.selectedApps.forEach((id) => {
      const app = state.catalog.find((item) => item.id === id);
      if (!app) return;
      const chip = document.createElement("span");
      chip.className = `chip ${app.chip || ""}`.trim();
      chip.textContent = app.name;
      chips.appendChild(chip);
    });
  }

  function renderRail() {
    const rail = el("railItems");
    if (!rail) return;
    rail.innerHTML = "";
    state.selectedApps.forEach((id) => {
      const app = state.catalog.find((item) => item.id === id);
      if (!app) return;
      const item = document.createElement("button");
      item.className = "railitem";
      item.type = "button";
      item.setAttribute("draggable", "true");
      item.setAttribute("data-app-id", app.id);
      const dotClass = app.id === "gong"
        ? "railitem__dot--gong"
        : app.id === "salesforce"
        ? "railitem__dot--sf"
        : app.id === "apollo"
        ? "railitem__dot--apollo"
        : app.id === "slack"
        ? "railitem__dot--slack"
        : "railitem__dot--agent";
      item.innerHTML = `<span class="railitem__dot ${dotClass}"></span> ${app.name}`;
      item.addEventListener("dragstart", (event) => {
        event.dataTransfer.setData("text/plain", app.id);
      });
      rail.appendChild(item);
    });
  }

  function toggleSelection(appId) {
    if (!appId) return;
    if (state.selectedApps.includes(appId)) {
      state.selectedApps = state.selectedApps.filter((id) => id !== appId);
    } else {
      state.selectedApps.push(appId);
    }
    saveSelection();
    renderCatalog();
    renderChips();
    renderRail();
  }

  function collectNodes() {
    state.nodes.clear();
    document.querySelectorAll(".node[data-node-id]").forEach((node) => {
      const id = node.getAttribute("data-node-id");
      if (id) state.nodes.set(id, node);
    });
  }

  function ensureDefs(svg) {
    const existing = svg.querySelector("defs");
    if (existing) return existing.cloneNode(true);
    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const marker = document.createElementNS("http://www.w3.org/2000/svg", "marker");
    marker.setAttribute("id", "arrow");
    marker.setAttribute("markerWidth", "10");
    marker.setAttribute("markerHeight", "10");
    marker.setAttribute("refX", "7");
    marker.setAttribute("refY", "3");
    marker.setAttribute("orient", "auto");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M0,0 L8,3 L0,6");
    marker.appendChild(path);
    defs.appendChild(marker);
    return defs;
  }

  function getNodeCenter(node, canvasRect) {
    const rect = node.getBoundingClientRect();
    return {
      x: rect.left - canvasRect.left + rect.width / 2,
      y: rect.top - canvasRect.top + rect.height / 2,
    };
  }

  function drawLinks() {
    const svg = document.getElementById("wireLayer");
    const canvas = document.getElementById("canvas");
    if (!svg || !canvas) return;
    const defs = ensureDefs(svg);
    svg.innerHTML = "";
    svg.appendChild(defs);
    const canvasRect = canvas.getBoundingClientRect();
    state.links.forEach((link, index) => {
      const fromNode = state.nodes.get(link.from);
      const toNode = state.nodes.get(link.to);
      if (!fromNode || !toNode) return;
      const from = getNodeCenter(fromNode, canvasRect);
      const to = getNodeCenter(toNode, canvasRect);
      const dx = Math.max(60, Math.abs(to.x - from.x) / 2);
      const d = `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${to.x - dx} ${to.y}, ${to.x} ${to.y}`;
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      path.setAttribute("class", "wire");
      path.setAttribute("marker-end", "url(#arrow)");
      path.setAttribute("data-link-index", String(index));
      svg.appendChild(path);
      if (link.label) {
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("class", "wire-label");
        text.setAttribute("x", String((from.x + to.x) / 2));
        text.setAttribute("y", String((from.y + to.y) / 2 - 6));
        text.textContent = link.label;
        svg.appendChild(text);
      }
    });
  }

  function startTempLink(fromNode, canvasRect) {
    const svg = document.getElementById("wireLayer");
    if (!svg) return;
    const from = getNodeCenter(fromNode, canvasRect);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("class", "wire");
    path.setAttribute("marker-end", "url(#arrow)");
    svg.appendChild(path);
    state.tempLink = { path, from };
  }

  function updateTempLink(x, y) {
    if (!state.tempLink) return;
    const from = state.tempLink.from;
    const dx = Math.max(60, Math.abs(x - from.x) / 2);
    const d = `M ${from.x} ${from.y} C ${from.x + dx} ${from.y}, ${x - dx} ${y}, ${x} ${y}`;
    state.tempLink.path.setAttribute("d", d);
  }

  function clearTempLink() {
    if (!state.tempLink) return;
    if (state.tempLink.path && state.tempLink.path.parentElement) {
      state.tempLink.path.parentElement.removeChild(state.tempLink.path);
    }
    state.tempLink = null;
  }

  function setSelectedNode(nodeId) {
    state.selectedNodeId = nodeId;
    state.nodes.forEach((node, id) => {
      node.classList.toggle("node--selected", id === nodeId);
    });
  }

  function toggleLinkMode() {
    state.linkMode = !state.linkMode;
    state.linkSourceId = null;
    const btn = document.getElementById("linkModeBtn");
    if (btn) {
      btn.classList.toggle("is-active", state.linkMode);
    }
    setSelectedNode(null);
  }

  function addLink(fromId, toId) {
    if (!fromId || !toId || fromId === toId) return;
    const exists = state.links.some((link) => link.from === fromId && link.to === toId);
    if (exists) return;
    state.links.push({ from: fromId, to: toId, label: "" });
    drawLinks();
  }

  function bindNodeInteractions() {
    const canvas = document.getElementById("canvas");
    state.nodes.forEach((node, id) => {
      attachNodeHandlers(node, id, canvas);
    });

    if (canvas) {
      canvas.addEventListener("click", (event) => {
        if (event.target.classList.contains("node")) return;
        if (event.target.closest(".node")) return;
        setSelectedNode(null);
      });
    }
  }

  function attachNodeHandlers(node, id, canvas) {
    node.addEventListener("mousedown", (event) => {
      if (event.target.closest("button")) return;
      const canvasRect = canvas.getBoundingClientRect();

      if (state.linkMode) {
        event.preventDefault();
        state.linkSourceId = id;
        setSelectedNode(id);
        startTempLink(node, canvasRect);

        const onMove = (moveEvent) => {
          const x = moveEvent.clientX - canvasRect.left;
          const y = moveEvent.clientY - canvasRect.top;
          updateTempLink(x, y);
        };

        const onUp = (upEvent) => {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
          const targetNode = upEvent.target.closest(".node[data-node-id]");
          const targetId = targetNode ? targetNode.getAttribute("data-node-id") : null;
          if (targetId && targetId !== id) {
            addLink(id, targetId);
          }
          clearTempLink();
          state.linkSourceId = null;
          setSelectedNode(null);
        };

        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
        return;
      }

      const rect = node.getBoundingClientRect();
      const offsetX = event.clientX - rect.left;
      const offsetY = event.clientY - rect.top;

      const onMove = (moveEvent) => {
        const x = moveEvent.clientX - canvasRect.left - offsetX;
        const y = moveEvent.clientY - canvasRect.top - offsetY;
        node.style.left = `${x}px`;
        node.style.top = `${y}px`;
        drawLinks();
      };

      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
      };

      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    });

    node.addEventListener("click", (event) => {
      if (event.target.closest("button")) return;
      if (!state.linkMode) {
        setSelectedNode(id);
      }
    });
  }

  function createNodeElement(app, nodeId, x, y) {
    const node = document.createElement("article");
    node.className = "node";
    node.setAttribute("data-node-id", nodeId);
    node.style.left = `${x}px`;
    node.style.top = `${y}px`;
    node.innerHTML = `
      <div class="node__icon">${app.icon}</div>
      <div class="node__content">
        <div class="node__title">${app.name}</div>
        <div class="node__subtitle">${app.desc || "App"}</div>
      </div>
      <div class="ports">
        <div class="port port--in"></div>
        <div class="port port--out"></div>
      </div>
    `;
    return node;
  }

  function addNodeFromApp(appId, clientX, clientY) {
    const canvas = document.getElementById("canvas");
    if (!canvas) return;
    const app = state.catalog.find((item) => item.id === appId);
    if (!app) return;
    const canvasRect = canvas.getBoundingClientRect();
    const x = clientX - canvasRect.left;
    const y = clientY - canvasRect.top;
    const nodeId = `node_${Date.now()}_${Math.random().toString(16).slice(2)}`;
    const node = createNodeElement(app, nodeId, x, y);
    canvas.appendChild(node);
    state.nodes.set(nodeId, node);
    attachNodeHandlers(node, nodeId, canvas);
    state.workflowEmpty = false;
    storage.set("workflowEmpty", "0");
    drawLinks();
  }

  function bindLinkInteractions() {
    const svg = document.getElementById("wireLayer");
    if (!svg) return;
    svg.addEventListener("click", (event) => {
      const path = event.target.closest("path[data-link-index]");
      if (!path) return;
      const index = Number(path.getAttribute("data-link-index"));
      const link = state.links[index];
      if (!link) return;
      const label = prompt("Nom de l'action / transition", link.label || "");
      if (label === null) return;
      link.label = label.trim();
      drawLinks();
    });
  }

  function initCanvas() {
    collectNodes();
    if (state.workflowEmpty) {
      state.nodes.forEach((node) => node.remove());
      state.nodes.clear();
      state.links = [];
      drawLinks();
    } else if (!state.links.length) {
      state.links = [
        { from: "trigger", to: "agent", label: "" },
        { from: "agent", to: "decision", label: "" },
        { from: "decision", to: "slack-add", label: "" },
        { from: "decision", to: "slack-update", label: "" },
      ];
    }
    bindNodeInteractions();
    bindLinkInteractions();
    drawLinks();
    window.addEventListener("resize", drawLinks);
    const canvas = document.getElementById("canvas");
    if (canvas) {
      canvas.addEventListener("dragover", (event) => {
        event.preventDefault();
      });
      canvas.addEventListener("drop", (event) => {
        event.preventDefault();
        const appId = event.dataTransfer.getData("text/plain");
        if (appId) {
          addNodeFromApp(appId, event.clientX, event.clientY);
        }
      });
    }
  }

  function resetWorkflowEmpty() {
    const canvas = document.getElementById("canvas");
    if (!canvas) return;
    canvas.querySelectorAll(".node, .bubble").forEach((node) => node.remove());
    state.nodes.clear();
    state.links = [];
    state.workflowEmpty = true;
    storage.set("workflowEmpty", "1");
    drawLinks();
  }

  function copyInput(id) {
    const target = el(id);
    if (!target || !target.value) return;
    target.select();
    target.setSelectionRange(0, 99999);
    document.execCommand("copy");
    setMessage("Copie effectuee.");
  }

  function init() {
    if (apiBaseInput) {
      apiBaseInput.value = state.apiBaseUrl;
      apiBaseInput.addEventListener("change", (e) => setApiBaseUrl(e.target.value));
    }
    if (n8nWebhookUrlInput) {
      n8nWebhookUrlInput.value = storage.get("n8nWebhookUrl", "");
      n8nWebhookUrlInput.addEventListener("change", (e) => {
        storage.set("n8nWebhookUrl", e.target.value.trim());
      });
    }
    loadSelection();
    renderCatalog();
    renderChips();
    renderRail();
    initCanvas();

    const linkModeBtn = document.getElementById("linkModeBtn");
    if (linkModeBtn) {
      linkModeBtn.addEventListener("click", toggleLinkMode);
    }
    if (logoutBtn) {
      logoutBtn.addEventListener("click", logout);
    }
    if (adminDbBtn) {
      adminDbBtn.addEventListener("click", openDbOverlay);
    }
    if (adminDbClose) {
      adminDbClose.addEventListener("click", closeDbOverlay);
    }
    if (adminDbRefresh) {
      adminDbRefresh.addEventListener("click", loadDbInfo);
    }
    if (adminCreateCompany) {
      adminCreateCompany.addEventListener("click", createCompanyFromAdmin);
    }
    if (adminResetBtn) {
      adminResetBtn.addEventListener("click", resetDatabase);
    }
    if (testN8nBtn) {
      testN8nBtn.addEventListener("click", testN8n);
    }

    if (state.onboardingComplete) {
      hideOnboarding();
    } else {
      show(3);
    }
    if (companyNameLabel && state.companyName && !state.token) {
      companyNameLabel.textContent = state.companyName;
    }
    loadCurrentUser();
  }

  async function testN8n() {
    const url = n8nWebhookUrlInput ? n8nWebhookUrlInput.value.trim() : "";
    if (!url) {
      console.warn("[n8n] URL manquante");
      return;
    }
    const payload = {
      companyName: state.companyName || null,
      selectedApps: state.selectedApps,
      links: state.links,
      sentAt: new Date().toISOString(),
    };
    console.log("[n8n] proxy POST", url, payload);
    try {
      const data = await apiFetch("/n8n/test", {
        method: "POST",
        body: JSON.stringify({ url, payload }),
      });
      console.log("[n8n] response", data);
    } catch (err) {
      console.error("[n8n] error", err);
    }
  }

  if (overlay) {
    overlay.addEventListener("click", async (e) => {
      const nextBtn = e.target.closest("[data-next]");
      const backBtn = e.target.closest("[data-back]");
      const finishBtn = e.target.closest("[data-finish]");
      const actionBtn = e.target.closest("[data-action]");
      const copyBtn = e.target.closest("[data-copy]");
      const jumpBtn = e.target.closest("[data-jump]");

      if (copyBtn) {
        copyInput(copyBtn.getAttribute("data-copy"));
      }

      if (actionBtn) {
        const action = actionBtn.getAttribute("data-action");
        try {
          if (action === "setup") {
            const ok = await runSetup();
            if (ok) show(4);
            return;
          }
          if (action === "login") {
            const ok = await runLogin();
            if (ok) show(5);
            return;
          }
          if (action === "create-api-key") {
            await createApiKey();
            return;
          }
          if (action === "create-company") {
            await createCompanyOnly();
            return;
          }
        } catch (err) {
          setMessage(err.message, true);
          return;
        }
      }

      if (jumpBtn) {
        const target = Number(jumpBtn.getAttribute("data-jump"));
        if (steps.includes(target)) {
          show(target);
        }
      }

      if (nextBtn) {
        const idx = steps.indexOf(current);
        show(steps[Math.min(idx + 1, steps.length - 1)]);
      }
      if (backBtn) {
        const idx = steps.indexOf(current);
        show(steps[Math.max(idx - 1, 0)]);
      }
      if (finishBtn) {
        hideOnboarding();
      }
    });
  }

  const searchInput = el("appSearch");
  if (searchInput) {
    searchInput.addEventListener("input", renderCatalog);
  }

  init();
})();
