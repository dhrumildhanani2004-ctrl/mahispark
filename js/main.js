(function () {
  const D = window.MAHISPARK_DATA;

  const ICONS = {
    code: "⟨/⟩",
    palette: "✦",
    smartphone: "▣",
    server: "◈",
    trending: "↗",
    cloud: "☁",
    instagram: "◎",
    megaphone: "▲"
  };

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(msg, isError) {
    let t = document.getElementById("ms-toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "ms-toast";
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.toggle("error", !!isError);
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 3200);
  }

  function renderNavbar() {
    const mount = document.getElementById("site-header");
    if (!mount) return;
    const rawPage = (location.pathname.split("/").pop() || "index.html").toLowerCase();
    const page = rawPage === "" ? "index.html" : rawPage;
    const links = [
      ["index.html", "Home"],
      ["services.html", "Services"],
      ["portfolio.html", "Portfolio"],
      ["method.html", "Method"],
      ["success.html", "Success"],
      ["about.html", "About Us"],
      ["contact.html", "Contact Us"]
    ];
    mount.innerHTML = `
      <div id="scroll-progress" style="position:fixed;top:0;left:0;height:2px;width:0%;z-index:100;background:linear-gradient(90deg,#7c3aed,#06b6d4);pointer-events:none;"></div>
      <header class="navbar" id="navbar">
        <div class="nav-inner">
          <a href="index.html" class="brand" aria-label="MahiSpark IT Solution Home">
            <img class="brand-logo-img" src="assets/mahispark-logo.png" alt="MahiSpark IT Solution" />
          </a>
          <nav class="nav-links" aria-label="Main navigation">
            ${links.map(([href, label]) => `<a href="${href}" class="${page === href ? "active" : ""}">${label}</a>`).join("")}
          </nav>
          <div class="nav-actions">
            <a href="contact.html" class="btn btn-primary btn-sm">Start Project</a>
            <button class="menu-btn" id="menu-open" aria-label="Open menu">☰</button>
          </div>
        </div>
      </header>
      <div class="mobile-menu" id="mobile-menu" aria-hidden="true">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <a href="index.html" class="brand" style="border:0;padding:0;" aria-label="MahiSpark Home"><img class="brand-logo-img" src="assets/mahispark-logo.png" alt="MahiSpark IT Solution" /></a>
          <button class="menu-btn" id="menu-close" style="display:inline-flex;" aria-label="Close menu">✕</button>
        </div>
        ${links.map(([href, label]) => `<a href="${href}">${label}</a>`).join("")}
        <a href="contact.html" class="btn btn-primary" style="margin-top:14px;border:0;">Start Project</a>
      </div>
    `;
    const navbar = document.getElementById("navbar");
    const prog = document.getElementById("scroll-progress");
    const onScroll = () => {
      navbar.classList.toggle("scrolled", window.scrollY > 30);
      if (prog) {
        const h = document.documentElement.scrollHeight - window.innerHeight;
        prog.style.width = h > 0 ? Math.min(100, (window.scrollY / h) * 100) + "%" : "0%";
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.getElementById("menu-open").onclick = () => document.getElementById("mobile-menu").classList.add("open");
    document.getElementById("menu-close").onclick = () => document.getElementById("mobile-menu").classList.remove("open");
  }

  function renderFooter() {
    const mount = document.getElementById("site-footer");
    if (!mount) return;
    mount.innerHTML = `
      <footer class="footer">
        <div class="container">
          <div class="footer-grid">
            <div>
              <a href="index.html" class="brand" style="margin-bottom:16px;" aria-label="MahiSpark Home">
                <img class="brand-logo-img footer-logo-img" src="assets/mahispark-logo.png" alt="MahiSpark IT Solution" />
              </a>
              <p style="color:var(--text-muted);font-size:0.9rem;margin-bottom:14px;">${esc(D.brand.location)}</p>
              <span class="eyebrow" style="margin:0;"><span class="dot dot-green"></span>Available for Projects</span>
            </div>
            <div>
              <h4>Services</h4>
              <ul>
                ${D.services.map(s => `<li><a href="services.html#${s.id}">${esc(s.title)}</a></li>`).join("")}
              </ul>
            </div>
            <div>
              <h4>Company</h4>
              <ul>
                <li><a href="about.html">About Us</a></li>
                <li><a href="method.html">Our Method</a></li>
                <li><a href="portfolio.html">Portfolio</a></li>
                <li><a href="success.html">Success</a></li>
                <li><a href="blog.html">Blog</a></li>
                <li><a href="contact.html">Contact Us</a></li>
              </ul>
            </div>
            <div>
              <h4>Get in Touch</h4>
              <ul>
                <li><a href="mailto:${esc(D.brand.email)}">${esc(D.brand.email)}</a></li>
                <li><a href="tel:${esc(D.brand.phoneRaw)}">${esc(D.brand.phoneDisplay)}</a></li>
                <li><a href="${esc(D.brand.whatsapp)}" target="_blank" rel="noopener">WhatsApp Chat</a></li>
              </ul>
            </div>
          </div>
          <div class="footer-bottom">
            <p>© ${D.brand.year} ${esc(D.brand.shortName)} — All Rights Reserved</p>
            <p>Designed &amp; Engineered by <span style="color:var(--text-muted);font-weight:500;">MahiSpark</span></p>
          </div>
        </div>
      </footer>
      <a class="wa-float" href="${esc(D.brand.whatsapp)}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp" title="Chat on WhatsApp">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 13.97c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.18-1.57-1.18-2.99 0-1.42.74-2.12 1.01-2.41.26-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.13.58.17.29.74 1.22 1.59 1.98 1.09.97 2.01 1.27 2.3 1.41.29.14.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.14.26.1 1.67.79 1.96.93.29.14.48.22.55.34.07.12.07.69-.17 1.37z"/>
        </svg>
      </a>
    `;
  }

  function animateCounters() {
    const els = document.querySelectorAll("[data-count]");
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        const target = parseFloat(el.dataset.count);
        const suffix = el.dataset.suffix || "";
        const isFloat = String(target).includes(".");
        const dur = 1100;
        const start = performance.now();
        function tick(now) {
          const p = Math.min(1, (now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          const val = target * eased;
          el.textContent = (isFloat ? val.toFixed(1) : Math.round(val)) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.25 });
    els.forEach((el) => io.observe(el));
  }

  function buildMarquee(containerId, items, isTech) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const dup = [...items, ...items];
    el.innerHTML = dup.map((i) => `<span class="marquee-pill ${isTech ? "tech" : ""}">${esc(i)}</span>`).join("");
  }

  function renderProjectCard(p) {
    const fallbackImg = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1400&auto=format&fit=crop";
    return `
      <article class="project-card" data-project-id="${esc(p.id)}" tabindex="0" role="button" aria-label="Open ${esc(p.title)} case study">
        <div class="project-img-wrap">
          <img src="${esc(p.image || fallbackImg)}" alt="${esc(p.title)}" loading="lazy" onerror="this.src='${fallbackImg}'" />
          <span class="project-cat-badge">${esc(p.category || "Web Dev")}</span>
          ${p.featured ? `<span class="project-featured-badge">Featured</span>` : ""}
        </div>
        <div class="project-body">
          <div class="project-client">${esc(p.client || "Client")}</div>
          <h3>${esc(p.title)}</h3>
          <p>${esc(p.description || "")}</p>
          <div class="tag-list">
            ${(p.tags || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join("")}
          </div>
          <div class="project-link">Explore Case Study <span>→</span></div>
        </div>
      </article>
    `;
  }

  function ensureModal() {
    let m = document.getElementById("project-modal");
    if (m) return m;
    m = document.createElement("div");
    m.id = "project-modal";
    m.className = "modal-backdrop";
    m.innerHTML = `<div class="modal-card" id="project-modal-card"></div>`;
    m.addEventListener("click", (e) => { if (e.target === m) closeModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
    document.body.appendChild(m);
    return m;
  }

  function closeModal() {
    const m = document.getElementById("project-modal");
    if (m) m.classList.remove("open");
    document.body.style.overflow = "";
  }

  function openProjectModal(p) {
    const m = ensureModal();
    const card = document.getElementById("project-modal-card");
    const fallbackImg = "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=1400&auto=format&fit=crop";
    const siteHref = p.links && p.links.website && p.links.website !== "#" ? p.links.website : null;
    const igHref = p.links && p.links.instagram && p.links.instagram !== "#" ? p.links.instagram : null;
    card.innerHTML = `
      <button class="modal-close" id="modal-close-btn" aria-label="Close modal">✕</button>
      <img class="modal-hero" src="${esc(p.image || fallbackImg)}" alt="${esc(p.title)}" onerror="this.src='${fallbackImg}'" />
      <div class="modal-content">
        <div class="project-client">${esc(p.client || "")} · ${esc(p.category || "Project")}</div>
        <h2>${esc(p.title)}</h2>
        <p style="color:var(--text-muted);margin-bottom:16px;">${esc(p.fullDesc || p.description || "")}</p>
        <div class="tag-list" style="margin-bottom:18px;">
          ${(p.tags || []).map((t) => `<span class="tag accent">${esc(t)}</span>`).join("")}
        </div>
        ${(p.challenge || p.solution) ? `
          <div class="modal-grid">
            ${p.challenge ? `<div class="modal-sub"><h4>The Challenge</h4><p>${esc(p.challenge)}</p></div>` : ""}
            ${p.solution ? `<div class="modal-sub"><h4>The Solution</h4><p>${esc(p.solution)}</p></div>` : ""}
          </div>
        ` : ""}
        ${(p.results && p.results.length) ? `
          <h4 style="font-family:var(--font-display);font-size:1.1rem;margin-top:8px;">Key Results</h4>
          <ul class="results-list">${p.results.map((r) => `<li>✓ ${esc(r)}</li>`).join("")}</ul>
        ` : ""}
        <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:28px;">
          ${siteHref ? `<a class="btn btn-primary btn-sm" href="${esc(siteHref)}" target="_blank" rel="noopener">Visit Live Project ↗</a>` : ""}
          ${igHref ? `<a class="btn btn-ghost btn-sm" href="${esc(igHref)}" target="_blank" rel="noopener">Instagram ↗</a>` : ""}
          <a class="btn btn-white btn-sm" href="contact.html">Build Similar Project</a>
        </div>
      </div>
    `;
    document.getElementById("modal-close-btn").onclick = closeModal;
    m.classList.add("open");
    document.body.style.overflow = "hidden";
  }

  function bindProjectCards(container, projects) {
    container.querySelectorAll("[data-project-id]").forEach((card) => {
      const open = () => {
        const found = projects.find((x) => x.id === card.dataset.projectId);
        if (found) openProjectModal(found);
      };
      card.addEventListener("click", open);
      card.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); }
      });
    });
  }

  function renderServices(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = D.services.map((s) => `
      <a href="services.html#${s.id}" class="card service-card" id="${s.id}">
        <div class="service-icon" style="color:${s.accent};border-color:${s.accent}44;background:${s.accent}1a;">${ICONS[s.icon] || "✦"}</div>
        <h3>${esc(s.title)}</h3>
        <p class="sub">${esc(s.desc)}</p>
        <ul class="service-features">${s.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>
      </a>
    `).join("");
  }

  async function renderStatsGrid(containerId) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const stats = window.PortfolioStore
      ? await window.PortfolioStore.loadStats()
      : D.homeStats;
    el.innerHTML = stats.map((s) => {
      const num = Number.isInteger(Number(s.value)) ? Number(s.value) : Number(s.value);
      return `
        <div>
          <div class="stat-num" data-count="${esc(num)}" data-suffix="${esc(s.suffix || "")}">0${esc(s.suffix || "")}</div>
          <div class="stat-label">${esc(s.label || "")}</div>
        </div>
      `;
    }).join("");
    animateCounters();
  }

  window.MS = { esc, showToast, renderNavbar, renderFooter, animateCounters, buildMarquee, renderProjectCard, bindProjectCards, openProjectModal, renderServices, renderStatsGrid };

  document.addEventListener("DOMContentLoaded", () => {
    renderNavbar();
    renderFooter();
    animateCounters();
  });
})();
