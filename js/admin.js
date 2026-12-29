(function () {
  const { esc, showToast } = window.MS;
  const CATEGORIES = ["Web Dev", "Mobile", "UI/UX", "Marketing"];
  let projects = [];
  let stats = [];
  let editingId = null;
  let uploadedImage = "";
  let initializedEditor = false;

  const $ = (id) => document.getElementById(id);

  function slugify(str) {
    return (str || "project")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "project-" + Date.now();
  }

  function showLogin(errMsg) {
    $("login-gate").style.display = "flex";
    $("admin-workspace").style.display = "none";
    const err = $("login-error");
    if (errMsg) {
      err.textContent = errMsg;
      err.style.display = "block";
    } else {
      err.style.display = "none";
    }
  }

  function renderStatsEditor() {
    const grid = $("stats-editor-grid");
    if (!grid) return;
    grid.innerHTML = stats.map((s, i) => `
      <div style="padding:14px;border-radius:14px;border:1px solid var(--border);background:rgba(255,255,255,0.025);display:flex;flex-direction:column;gap:8px;">
        <div style="font-family:var(--font-mono);font-size:0.7rem;color:#a78bfa;text-transform:uppercase;">Stat #${i + 1}</div>
        <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,82px);gap:8px;">
          <input type="number" step="any" data-stat-idx="${i}" data-stat-field="value" value="${esc(s.value)}" placeholder="150"
            style="width:100%;min-width:0;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border-strong);color:#fff;font-size:0.95rem;" />
          <input type="text" data-stat-idx="${i}" data-stat-field="suffix" value="${esc(s.suffix || "")}" placeholder="+"
            style="width:100%;min-width:0;padding:10px 10px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border-strong);color:#fff;font-size:0.95rem;" />
        </div>
        <input type="text" data-stat-idx="${i}" data-stat-field="label" value="${esc(s.label || "")}" placeholder="Projects"
          style="width:100%;min-width:0;padding:9px 12px;border-radius:10px;background:rgba(255,255,255,0.04);border:1px solid var(--border-strong);color:#d4d4d4;font-size:0.86rem;" />
      </div>
    `).join("");
  }

  async function showWorkspace(username) {
    $("auth-user").textContent = username || "admin";
    $("login-gate").style.display = "none";
    $("admin-workspace").style.display = "block";
    projects = await window.PortfolioStore.loadProjects();
    stats = await window.PortfolioStore.loadStats();
    renderList();
    renderStatsEditor();
    if (!initializedEditor) {
      bindEditor();
      initializedEditor = true;
    }
    const editParam = new URLSearchParams(location.search).get("edit");
    if (editParam) window.AdminApp.edit(editParam);
  }

  function renderList() {
    const list = $("admin-list");
    const count = $("project-count");
    if (count) count.textContent = `${projects.length} project${projects.length === 1 ? "" : "s"}`;
    if (!projects.length) {
      list.innerHTML = `<div class="card" style="text-align:center;color:var(--text-muted);">No projects yet. Add your first project from the form!</div>`;
      return;
    }
    const fallbackImg = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=600&auto=format&fit=crop";
    list.innerHTML = projects.map((p, idx) => `
      <div class="admin-item ${p.id === editingId ? "editing" : ""}">
        <img class="admin-thumb" src="${esc(p.image || fallbackImg)}" alt="${esc(p.title)}" onerror="this.src='${fallbackImg}'" />
        <div class="admin-item-info">
          <h4>${esc(p.title)} ${p.featured ? `<span style="color:#c07eff;font-size:0.75rem;">★</span>` : ""}</h4>
          <small>${esc(p.client || "No client")} · ${esc(p.category || "Web Dev")}</small>
        </div>
        <div class="admin-item-actions">
          <button type="button" class="icon-btn" title="Move Up" onclick="AdminApp.move(${idx}, -1)">↑</button>
          <button type="button" class="icon-btn" title="Move Down" onclick="AdminApp.move(${idx}, 1)">↓</button>
          <button type="button" class="icon-btn" title="Toggle Featured" onclick="AdminApp.toggleFeatured('${esc(p.id)}')">${p.featured ? "★" : "☆"}</button>
          <button type="button" class="icon-btn" title="Edit" onclick="AdminApp.edit('${esc(p.id)}')">✎</button>
          <button type="button" class="icon-btn" title="Delete" style="color:#ff8e88;" onclick="AdminApp.del('${esc(p.id)}')">🗑</button>
        </div>
      </div>
    `).join("");
  }

  function resetForm() {
    editingId = null;
    uploadedImage = "";
    $("form-heading").textContent = "Add New Project";
    $("p-title").value = "";
    $("p-client").value = "";
    $("p-category").value = "Web Dev";
    $("p-featured").checked = true;
    $("p-desc").value = "";
    $("p-full").value = "";
    $("p-challenge").value = "";
    $("p-solution").value = "";
    $("p-results").value = "";
    $("p-tags").value = "";
    $("p-image").value = "";
    $("p-website").value = "";
    $("p-instagram").value = "";
    $("p-preview").style.display = "none";
    $("p-preview").removeAttribute("src");
    $("save-btn").textContent = "Add Project & Save";
    $("cancel-edit-btn").style.display = "none";
    renderList();
  }

  function fillForm(p) {
    editingId = p.id;
    uploadedImage = p.image || "";
    $("form-heading").textContent = `Editing: ${p.title}`;
    $("p-title").value = p.title || "";
    $("p-client").value = p.client || "";
    $("p-category").value = CATEGORIES.includes(p.category) ? p.category : "Web Dev";
    $("p-featured").checked = !!p.featured;
    $("p-desc").value = p.description || "";
    $("p-full").value = p.fullDesc || "";
    $("p-challenge").value = p.challenge || "";
    $("p-solution").value = p.solution || "";
    $("p-results").value = (p.results || []).join("\n");
    $("p-tags").value = (p.tags || []).join(", ");
    $("p-image").value = p.image || "";
    $("p-website").value = (p.links && p.links.website && p.links.website !== "#") ? p.links.website : "";
    $("p-instagram").value = (p.links && p.links.instagram && p.links.instagram !== "#") ? p.links.instagram : "";
    if (p.image) {
      $("p-preview").src = p.image;
      $("p-preview").style.display = "block";
    } else {
      $("p-preview").style.display = "none";
      $("p-preview").removeAttribute("src");
    }
    $("save-btn").textContent = "Update Project & Save";
    $("cancel-edit-btn").style.display = "inline-flex";
    renderList();
    $("editor-card").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function persist(msgOverride) {
    try {
      const res = await window.PortfolioStore.saveProjects(projects);
      showToast(msgOverride || res.message);
      renderList();
    } catch (err) {
      if (err.status === 401) {
        showLogin("Session expired. Please sign in again.");
        return;
      }
      showToast("Save failed: " + err.message, true);
    }
  }

  function makeUniqueId(title) {
    let base = slugify(title);
    let candidate = base;
    let n = 2;
    while (projects.some((p) => p.id === candidate)) candidate = `${base}-${n++}`;
    return candidate;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const title = $("p-title").value.trim();
    if (!title) return showToast("Project Title is required!", true);

    const imgUrl = $("p-image").value.trim() || uploadedImage || "";
    const obj = {
      id: editingId || makeUniqueId(title),
      title,
      client: $("p-client").value.trim() || "Client",
      category: $("p-category").value,
      featured: $("p-featured").checked,
      description: $("p-desc").value.trim(),
      fullDesc: $("p-full").value.trim() || $("p-desc").value.trim(),
      challenge: $("p-challenge").value.trim(),
      solution: $("p-solution").value.trim(),
      results: $("p-results").value.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
      tags: $("p-tags").value.split(",").map((s) => s.trim()).filter(Boolean),
      image: imgUrl,
      links: {
        website: $("p-website").value.trim() || "#",
        instagram: $("p-instagram").value.trim() || "#"
      }
    };

    if (editingId) {
      const i = projects.findIndex((x) => x.id === editingId);
      if (i !== -1) projects[i] = obj;
    } else {
      projects.unshift(obj);
    }

    await persist(editingId ? "Project updated & saved!" : "New project added & saved!");
    resetForm();
  }

  async function handleFile(file) {
    if (!file || !file.type.startsWith("image/")) {
      return showToast("Please select a valid image file.", true);
    }
    try {
      const path = await window.PortfolioStore.uploadImage(file);
      uploadedImage = path;
      $("p-image").value = path;
      $("p-preview").src = path;
      $("p-preview").style.display = "block";
      showToast("Image uploaded & ready!");
    } catch (err) {
      if (err.status === 401) {
        showLogin("Session expired. Please sign in again.");
        return;
      }
      showToast("Image upload failed: " + err.message, true);
    }
  }

  function bindEditor() {
    $("project-form").addEventListener("submit", handleSubmit);
    $("cancel-edit-btn").addEventListener("click", resetForm);

    $("p-image").addEventListener("input", (e) => {
      const v = e.target.value.trim();
      if (v) { $("p-preview").src = v; $("p-preview").style.display = "block"; }
      else { $("p-preview").style.display = "none"; $("p-preview").removeAttribute("src"); }
    });

    const dz = $("dropzone");
    const fi = $("file-input");
    dz.addEventListener("click", () => fi.click());
    fi.addEventListener("change", (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); });
    dz.addEventListener("dragover", (e) => { e.preventDefault(); dz.style.borderColor = "var(--purple)"; });
    dz.addEventListener("dragleave", () => { dz.style.borderColor = ""; });
    dz.addEventListener("drop", (e) => {
      e.preventDefault();
      dz.style.borderColor = "";
      if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });

    $("export-btn").addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(projects, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "portfolio.json";
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("Exported portfolio.json!");
    });

    $("import-btn").addEventListener("click", () => $("import-input").click());
    $("import-input").addEventListener("change", async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const parsed = JSON.parse(await f.text());
        if (!Array.isArray(parsed)) throw new Error("JSON must be an array of projects");
        projects = parsed;
        await persist(`Imported ${projects.length} projects & saved!`);
      } catch (err) {
        showToast("Invalid JSON: " + err.message, true);
      }
      e.target.value = "";
    });

    $("reset-btn").addEventListener("click", async () => {
      if (!confirm("Reset portfolio back to original 3 MahiSpark projects?")) return;
      projects = structuredClone(window.PortfolioStore.DEFAULT_PROJECTS);
      resetForm();
      await persist("Reset to default MahiSpark projects!");
    });

    $("save-stats-btn").addEventListener("click", async () => {
      const next = stats.map((s, i) => {
        const valEl = document.querySelector(`[data-stat-idx="${i}"][data-stat-field="value"]`);
        const sufEl = document.querySelector(`[data-stat-idx="${i}"][data-stat-field="suffix"]`);
        const lblEl = document.querySelector(`[data-stat-idx="${i}"][data-stat-field="label"]`);
        const rawVal = parseFloat(valEl ? valEl.value : s.value);
        return {
          value: Number.isFinite(rawVal) ? rawVal : 0,
          suffix: sufEl ? sufEl.value.trim() : (s.suffix || ""),
          label: lblEl ? lblEl.value.trim() : (s.label || "")
        };
      });
      try {
        const res = await window.PortfolioStore.saveStats(next);
        stats = next;
        showToast(res.message);
      } catch (err) {
        if (err.status === 401) return showLogin("Session expired. Please sign in again.");
        showToast("Failed to save stats: " + err.message, true);
      }
    });

    $("reset-stats-btn").addEventListener("click", async () => {
      if (!confirm("Reset stats back to original MahiSpark values (150+, 50+, 98%, 3yrs+, 10+, 12+)?")) return;
      stats = structuredClone(window.PortfolioStore.DEFAULT_STATS);
      renderStatsEditor();
      try {
        await window.PortfolioStore.saveStats(stats);
        showToast("Stats reset to defaults!");
      } catch (err) {
        if (err.status === 401) return showLogin("Session expired. Please sign in again.");
        showToast("Failed to reset stats: " + err.message, true);
      }
    });

    $("logout-btn").addEventListener("click", async () => {
      await fetch("/api/logout", { method: "POST", credentials: "same-origin" }).catch(() => {});
      showLogin();
      showToast("Logged out securely.");
    });

    $("toggle-pw-btn").addEventListener("click", () => {
      const p = $("pw-panel");
      p.style.display = p.style.display === "none" ? "block" : "none";
      $("pw-new-user").value = $("auth-user").textContent;
    });
    $("pw-cancel-btn").addEventListener("click", () => { $("pw-panel").style.display = "none"; });

    $("pw-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const r = await fetch("/api/auth/change-password", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentPassword: $("pw-current").value,
            newUsername: $("pw-new-user").value.trim(),
            newPassword: $("pw-new").value
          })
        });
        const data = await r.json();
        if (!r.ok) return showToast(data.error || "Failed to update password", true);
        $("auth-user").textContent = data.username;
        $("pw-current").value = "";
        $("pw-new").value = "";
        $("pw-panel").style.display = "none";
        showToast("Admin password updated successfully!");
      } catch (err) {
        showToast("Error: " + err.message, true);
      }
    });
  }

  window.AdminApp = {
    edit(id) {
      const found = projects.find((x) => x.id === id);
      if (found) fillForm(found);
    },
    async del(id) {
      const found = projects.find((x) => x.id === id);
      if (!found) return;
      if (!confirm(`Delete "${found.title}"?`)) return;
      projects = projects.filter((x) => x.id !== id);
      if (editingId === id) resetForm();
      await persist("Project deleted & saved!");
    },
    async move(idx, dir) {
      const target = idx + dir;
      if (target < 0 || target >= projects.length) return;
      const [item] = projects.splice(idx, 1);
      projects.splice(target, 0, item);
      await persist("Order updated & saved!");
    },
    async toggleFeatured(id) {
      const found = projects.find((x) => x.id === id);
      if (!found) return;
      found.featured = !found.featured;
      await persist(found.featured ? "Marked as Featured!" : "Removed from Featured.");
    }
  };

  document.addEventListener("DOMContentLoaded", async () => {
    $("login-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      $("login-btn").disabled = true;
      $("login-error").style.display = "none";
      try {
        const r = await fetch("/api/login", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            username: $("login-user").value.trim(),
            password: $("login-pass").value
          })
        });
        const data = await r.json();
        if (!r.ok) {
          showLogin(data.error || "Invalid credentials.");
        } else {
          $("login-pass").value = "";
          showToast("Welcome back, " + data.username + "!");
          await showWorkspace(data.username);
        }
      } catch {
        showLogin("Server unreachable. Start server.py via start.bat.");
      } finally {
        $("login-btn").disabled = false;
      }
    });

    const isServer = await window.PortfolioStore.checkServer();
    if (!isServer) {
      showLogin("Secure login requires the local/backend server (run start.bat).");
      $("login-btn").disabled = true;
      return;
    }

    try {
      const r = await fetch("/api/auth/status", { credentials: "same-origin", cache: "no-store" });
      const st = await r.json();
      if (st.authenticated) await showWorkspace(st.username);
      else showLogin();
    } catch {
      showLogin();
    }
  });
})();
