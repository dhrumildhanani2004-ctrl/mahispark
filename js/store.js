(function () {
  const STORAGE_KEY = "mahispark_portfolio_v1";
  let serverAvailable = null;

  const DEFAULT_PROJECTS = [
    {
      id: "agrosmart",
      title: "AgroSmart Platform",
      client: "Amreli Agri Exports",
      category: "Web Dev",
      featured: true,
      description: "A comprehensive supply chain management system for agricultural exporters in Gujarat.",
      fullDesc: "AgroSmart was built to solve the complex supply chain challenges faced by agricultural exporters in the Saurashtra region. The platform integrates real-time inventory tracking, GST-compliant invoicing, and direct communication channels with local farmers.",
      challenge: "Amreli Agri Exports struggled with manual record-keeping, lack of real-time visibility into their distributed warehouse network, and difficulty in managing payments to hundreds of seasonal farmers.",
      solution: "We developed a robust Next.js application backed by a real-time PostgreSQL database, optimized for low-bandwidth environments common in rural Gujarat.",
      results: [
        "35% Reduction in logistical overhead within 6 months",
        "100% Accuracy in GST compliance and tax filing",
        "Real-time tracking for 50+ distributed warehouses",
        "Easy onboarding and payment for 500+ local farmers"
      ],
      image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=2070&auto=format&fit=crop",
      tags: ["Next.js", "PostgreSQL", "Cloud Architecture", "Logistics"],
      links: { website: "#", instagram: "#" }
    },
    {
      id: "diamond-ledger",
      title: "Diamond Ledger Pro",
      client: "Surat-Amreli Gems",
      category: "Mobile",
      featured: true,
      description: "Precision inventory management for the diamond industry.",
      fullDesc: "Diamond Ledger Pro is a high-security inventory management system designed for the specific needs of the diamond cutting and polishing industry in Surat and Amreli.",
      challenge: "The diamond industry requires extreme precision (to the fraction of a carat) and high-security data handling. Off-the-shelf ERPs failed to provide the necessary workflows.",
      solution: "A React Native mobile app and a Node.js backend with end-to-end encryption, biometric authentication, and a custom ledger system.",
      results: [
        "Eliminated 95% of manual entry errors in grading",
        "Real-time inventory syncing across 5 international locations",
        "ISO 27001 compliant data security architecture",
        "Increased operational speed by 40% in processing"
      ],
      image: "assets/diamond-ledger.jpg",
      tags: ["React Native", "Node.js", "AWS", "Security"],
      links: { website: "#", instagram: "#" }
    },
    {
      id: "eduspark-lms",
      title: "EduSpark LMS",
      client: "Gujarat Education Society",
      category: "UI/UX",
      featured: true,
      description: "AI-driven learning management system for rural Gujarat.",
      fullDesc: "EduSpark LMS bridges the digital divide in rural Gujarat with interactive digitized education, offline access, and localized content in Gujarati and English.",
      challenge: "Schools in rural areas often suffer from poor internet connectivity and a lack of digital teaching materials.",
      solution: "We built a lightweight, AI-driven LMS using FastAPI and React with edge caching for video content.",
      results: [
        "Improved student engagement scores by 60%",
        "Successful deployment in 100+ rural schools",
        "20% increase in average test scores across pilot schools",
        "Digital curriculum access for 10,000+ students"
      ],
      image: "assets/eduspark-lms.jpg",
      tags: ["Python", "FastAPI", "React", "EdTech"],
      links: { website: "#", instagram: "#" }
    }
  ];

  async function checkServer() {
    if (serverAvailable !== null) return serverAvailable;
    try {
      const r = await fetch("/api/health", { cache: "no-store" });
      serverAvailable = r.ok;
    } catch {
      serverAvailable = false;
    }
    return serverAvailable;
  }

  async function loadProjects() {
    // 1. Live Python server API (reads data/portfolio.json)
    if (await checkServer()) {
      try {
        const r = await fetch("/api/portfolio", { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data)) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            return data;
          }
        }
      } catch {}
    }
    // 2. LocalStorage overrides (when opened as static site)
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    // 3. Static data/portfolio.json fetch (e.g. Vercel / Netlify / GitHub Pages)
    try {
      const r = await fetch("./data/portfolio.json", { cache: "no-store" });
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data)) return data;
      }
    } catch {}
    // 4. Built-in fallback (works even over file://)
    return structuredClone(DEFAULT_PROJECTS);
  }

  async function saveProjects(projects) {
    if (await checkServer()) {
      const r = await fetch("/api/portfolio", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(projects)
      });
      if (!r.ok) {
        const err = new Error(r.status === 401 ? "Admin login required" : "Failed to save to server");
        err.status = r.status;
        throw err;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
      return { mode: "disk", message: "Saved permanently to data/portfolio.json!" };
    }
    const err = new Error("Server required to save changes securely.");
    err.status = 401;
    throw err;
  }

  async function uploadImage(file) {
    if (await checkServer()) {
      const dataUrl = await fileToDataUrl(file);
      const r = await fetch("/api/upload", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filename: file.name, dataUrl })
      });
      if (!r.ok) {
        const err = new Error(r.status === 401 ? "Admin login required" : "Image upload failed");
        err.status = r.status;
        throw err;
      }
      const res = await r.json();
      return res.path;
    }
    const err = new Error("Server required to upload images securely.");
    err.status = 401;
    throw err;
  }

  function fileToDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  const STATS_STORAGE_KEY = "mahispark_stats_v1";
  const DEFAULT_STATS = [
    { value: 150, suffix: "+", label: "Projects" },
    { value: 50, suffix: "+", label: "Clients" },
    { value: 98, suffix: "%", label: "Success" },
    { value: 3, suffix: "yrs+", label: "Age" },
    { value: 10, suffix: "+", label: "Industries" },
    { value: 12, suffix: "+", label: "Engineers" }
  ];

  async function loadStats() {
    if (await checkServer()) {
      try {
        const r = await fetch("/api/stats", { cache: "no-store" });
        if (r.ok) {
          const data = await r.json();
          if (Array.isArray(data) && data.length) {
            localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(data));
            return data;
          }
        }
      } catch {}
    }
    try {
      const raw = localStorage.getItem(STATS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch {}
    try {
      const r = await fetch("./data/stats.json", { cache: "no-store" });
      if (r.ok) {
        const data = await r.json();
        if (Array.isArray(data) && data.length) return data;
      }
    } catch {}
    return structuredClone(DEFAULT_STATS);
  }

  async function saveStats(stats) {
    if (await checkServer()) {
      const r = await fetch("/api/stats", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(stats)
      });
      if (!r.ok) {
        const err = new Error(r.status === 401 ? "Admin login required" : "Failed to save stats");
        err.status = r.status;
        throw err;
      }
      localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(stats));
      return { ok: true, message: "Stats saved permanently to data/stats.json!" };
    }
    const err = new Error("Server required to save stats securely.");
    err.status = 401;
    throw err;
  }

  window.PortfolioStore = {
    STORAGE_KEY,
    DEFAULT_PROJECTS,
    DEFAULT_STATS,
    checkServer,
    loadProjects,
    saveProjects,
    uploadImage,
    loadStats,
    saveStats
  };
})();
