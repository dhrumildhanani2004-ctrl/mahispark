/* MahiSpark V4 — Lightweight Interactive 3D Engine (Zero Dependencies) */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ── 1. HERO 3D WIREFRAME ORB + ORBITAL RINGS + PARTICLE FIELD ─────────────
  function initHero3D() {
    const canvas = document.getElementById("hero-3d-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const hero = canvas.closest(".hero") || document.body;

    let W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    let mouseX = 0, mouseY = 0, targetMX = 0, targetMY = 0;
    let visible = true, raf = null;

    function resize() {
      const rect = hero.getBoundingClientRect();
      W = Math.max(320, rect.width);
      H = Math.max(480, rect.height);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      canvas.style.width = W + "px";
      canvas.style.height = H + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // Build icosahedron vertices & edges (crisp geometric 3D crystal core)
    const t = (1 + Math.sqrt(5)) / 2;
    const rawVerts = [
      [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
      [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
      [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]
    ].map(([x, y, z]) => {
      const len = Math.hypot(x, y, z);
      return [x / len, y / len, z / len];
    });

    const edges = [];
    for (let i = 0; i < rawVerts.length; i++) {
      for (let j = i + 1; j < rawVerts.length; j++) {
        const d = Math.hypot(
          rawVerts[i][0] - rawVerts[j][0],
          rawVerts[i][1] - rawVerts[j][1],
          rawVerts[i][2] - rawVerts[j][2]
        );
        if (d < 1.15) edges.push([i, j]);
      }
    }

    // Floating 3D outer particles
    const particles = Array.from({ length: 64 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 64);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const r = 1.45 + (i % 5) * 0.22;
      return {
        x: r * Math.sin(phi) * Math.cos(theta),
        y: r * Math.cos(phi),
        z: r * Math.sin(phi) * Math.sin(theta),
        size: 1.4 + (i % 3) * 0.8,
        color: i % 3 === 0 ? "#a78bfa" : i % 3 === 1 ? "#53eafd" : "#c07eff"
      };
    });

    function rot(v, ax, ay) {
      // Rotate Y
      const cy = Math.cos(ay), sy = Math.sin(ay);
      let x = v[0] * cy + v[2] * sy;
      let z = -v[0] * sy + v[2] * cy;
      let y = v[1];
      // Rotate X
      const cx = Math.cos(ax), sx = Math.sin(ax);
      const y2 = y * cx - z * sx;
      const z2 = y * sx + z * cx;
      return [x, y2, z2];
    }

    function project(v, cx, cy, scale) {
      const fov = 3.6;
      const p = fov / (fov - v[2]);
      return [cx + v[0] * scale * p, cy + v[1] * scale * p, v[2], p];
    }

    function drawRing(cx, cy, radius, tiltX, tiltY, spin, color, alpha) {
      const segs = 72;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2 + spin;
        const p3 = rot([Math.cos(a) * radius, 0, Math.sin(a) * radius], tiltX, tiltY);
        const [px, py] = project(p3, cx, cy, 1);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    let angleY = 0, angleX = 0.35;

    function frame() {
      if (!visible) { raf = null; return; }
      ctx.clearRect(0, 0, W, H);

      mouseX += (targetMX - mouseX) * 0.06;
      mouseY += (targetMY - mouseY) * 0.06;
      if (!prefersReduced) angleY += 0.0045;

      const cx = W * 0.5 + mouseX * 26;
      const cy = H * 0.48 + mouseY * 18;
      const scale = Math.min(W, H) * 0.27;
      const ax = angleX + mouseY * 0.45;
      const ay = angleY + mouseX * 0.6;

      // Ambient 3D core glow
      const glow = ctx.createRadialGradient(cx, cy, scale * 0.05, cx, cy, scale * 1.45);
      glow.addColorStop(0, "rgba(124, 58, 237, 0.24)");
      glow.addColorStop(0.45, "rgba(6, 182, 212, 0.09)");
      glow.addColorStop(1, "rgba(5, 5, 5, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, scale * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Tilted orbital rings
      drawRing(cx, cy, scale * 1.38, 1.15 + mouseY * 0.25, ay * 0.6, angleY, "#7c3aed", 0.38);
      drawRing(cx, cy, scale * 1.62, 0.55 - mouseY * 0.2, -ay * 0.4, -angleY * 1.2, "#06b6d4", 0.28);
      drawRing(cx, cy, scale * 1.15, 1.45, ay * 0.8 + 0.8, angleY * 0.7, "#bd00ff", 0.22);

      // Project icosahedron vertices
      const proj = rawVerts.map((v) => project(rot(v, ax, ay), cx, cy, scale));

      // Draw wireframe edges with depth-based gradient
      ctx.lineWidth = 1.25;
      edges.forEach(([i, j]) => {
        const a = proj[i], b = proj[j];
        const depth = (a[2] + b[2]) * 0.5;
        const alpha = Math.max(0.08, Math.min(0.68, (depth + 1.2) / 2.2));
        const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
        g.addColorStop(0, `rgba(139, 92, 246, ${alpha})`);
        g.addColorStop(1, `rgba(6, 182, 212, ${alpha * 0.9})`);
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      });

      // Inner crystal core vertices
      proj.forEach(([x, y, z, p]) => {
        const r = Math.max(1.8, 3.6 * p);
        const alpha = Math.max(0.2, Math.min(1, (z + 1.2) / 2));
        ctx.fillStyle = z > 0 ? `rgba(83, 234, 253, ${alpha})` : `rgba(167, 139, 250, ${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      });

      // Orbiting 3D particles
      particles.forEach((pt) => {
        const v3 = rot([pt.x, pt.y, pt.z], ax * 0.65, ay * 0.85);
        const [x, y, z, p] = project(v3, cx, cy, scale);
        const alpha = Math.max(0.12, Math.min(0.85, (z + 2) / 3.6));
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(x, y, pt.size * p * 0.85, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (!prefersReduced) raf = requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);
    hero.addEventListener("pointermove", (e) => {
      const r = hero.getBoundingClientRect();
      targetMX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      targetMY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    }, { passive: true });
    hero.addEventListener("pointerleave", () => { targetMX = 0; targetMY = 0; });

    // Pause animation when hero scrolls offscreen to save CPU/RAM
    if ("IntersectionObserver" in window) {
      new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      }, { threshold: 0.05 }).observe(hero);
    }
    raf = requestAnimationFrame(frame);
  }

  // ── 2. 3D PERSPECTIVE TILT + MOUSE SPOTLIGHT ON CARDS ───────────────────
  function attachTilt(el) {
    if (el.dataset.tiltBound || prefersReduced) return;
    el.dataset.tiltBound = "1";
    el.classList.add("tilt-3d");

    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const rx = (0.5 - py) * 9;
      const ry = (px - 0.5) * 11;
      el.style.setProperty("--mx", (px * 100).toFixed(1) + "%");
      el.style.setProperty("--my", (py * 100).toFixed(1) + "%");
      el.style.transform = `perspective(950px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-5px)`;
    });

    el.addEventListener("pointerleave", () => {
      el.style.transform = "";
    });
  }

  function initTiltAll() {
    document
      .querySelectorAll(".project-card, .service-card, .workflow-grid .card, .spotlight")
      .forEach(attachTilt);
  }

  // Watch dynamically rendered cards (e.g. portfolio.html filters & home featured)
  function watchCards() {
    initTiltAll();
    const mo = new MutationObserver(() => initTiltAll());
    mo.observe(document.body, { childList: true, subtree: true });
  }

  // ── 3. CUSTOM LUXURY PURPLE/CYAN CURSOR (Desktop Fine Pointer Only) ────
  function initCustomCursor() {
    if (prefersReduced) return;
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    document.documentElement.classList.add("custom-cursor-on");
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "ms-cursor-dot";
    ring.className = "ms-cursor-ring";
    document.body.appendChild(dot);
    document.body.appendChild(ring);

    let mx = -100, my = -100, rx = -100, ry = -100;
    let shown = false, raf = null;

    function tick() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
      ring.style.transform = `translate3d(${rx.toFixed(2)}px, ${ry.toFixed(2)}px, 0)`;
      if (Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = null;
      }
    }

    function schedule() {
      if (!raf) raf = requestAnimationFrame(tick);
    }

    window.addEventListener("pointermove", (e) => {
      mx = e.clientX;
      my = e.clientY;
      if (!shown) {
        rx = mx; ry = my;
        dot.classList.add("is-visible");
        ring.classList.add("is-visible");
        shown = true;
      }
      schedule();
    }, { passive: true });

    document.addEventListener("pointerover", (e) => {
      const hit = e.target && e.target.closest("a, button, [role='button'], .project-card, .service-card, .filter-btn, .dot-btn, .dropzone");
      const overText = e.target && e.target.closest("input, textarea, select");
      if (overText) {
        dot.classList.remove("is-visible");
        ring.classList.remove("is-visible");
      } else if (shown) {
        dot.classList.add("is-visible");
        ring.classList.add("is-visible");
      }
      dot.classList.toggle("is-hover", !!hit);
      ring.classList.toggle("is-hover", !!hit);
    });

    window.addEventListener("pointerdown", () => { ring.classList.add("is-down"); });
    window.addEventListener("pointerup", () => { ring.classList.remove("is-down"); });
    document.addEventListener("mouseleave", () => {
      dot.classList.remove("is-visible");
      ring.classList.remove("is-visible");
      shown = false;
    });
  }

  // ── 4. SMOOTH SCROLL-REVEAL ANIMATIONS ──────────────────────────────────
  function initScrollReveal() {
    if (prefersReduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.05, rootMargin: "0px 0px -24px 0px" });

    function scan() {
      document.querySelectorAll(
        "section > .container, .card, .project-card, .spotlight, .testimonial-box, .cta-band, .footprint"
      ).forEach((el, idx) => {
        if (el.closest(".hero") || el.closest(".page-hero") || el.closest(".modal-backdrop")) return;
        if (!el.dataset.revealBound) {
          el.dataset.revealBound = "1";
          el.classList.add("reveal-item");
          if (el.matches(".card, .project-card")) {
            el.style.transitionDelay = ((idx % 4) * 50) + "ms";
          }
          io.observe(el);
        }
      });
    }
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
  }

  // ── 5. BUTTER-SMOOTH INERTIA WHEEL SCROLL (Lightweight Lenis-style) ─────
  function initSmoothScroll() {
    if (prefersReduced) return;
    if (!window.matchMedia || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    let current = window.scrollY;
    let target = window.scrollY;
    let running = false;

    function maxScroll() {
      return Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    }

    function step() {
      current += (target - current) * 0.11;
      window.scrollTo({ top: current, behavior: "instant" });
      if (Math.abs(target - current) > 0.6) {
        requestAnimationFrame(step);
      } else {
        window.scrollTo({ top: target, behavior: "instant" });
        running = false;
      }
    }

    window.addEventListener("wheel", (e) => {
      // Don't hijack scrolling inside modals, textareas, or when Ctrl-zooming
      if (e.ctrlKey || document.querySelector(".modal-backdrop.open") || e.target.closest("textarea, select, .mobile-menu.open")) {
        target = current = window.scrollY;
        return;
      }
      e.preventDefault();
      if (!running) { current = window.scrollY; target = window.scrollY; }
      target = Math.max(0, Math.min(maxScroll(), target + e.deltaY * 1.05));
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: false });

    window.addEventListener("scroll", () => {
      if (!running) { current = window.scrollY; target = window.scrollY; }
    }, { passive: true });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initHero3D();
    initCustomCursor();
    watchCards();
    initScrollReveal();
    initSmoothScroll();
  });
})();
