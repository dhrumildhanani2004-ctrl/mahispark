# MahiSpark Website (with Self-Managed Admin Panel)

Exact dark-luxury MahiSpark website built with pure HTML, CSS, JavaScript, and a lightweight Python stdlib server (`server.py`) — zero Node.js/npm setup required.

## Quick Start (Local)
1. Double-click `start.bat` (or run `python server.py`)
2. Open:
   - Website: `http://localhost:8080/`
   - Admin Login: `http://localhost:8080/admin.html`

## Features
- **Public Pages:** `index.html`, `services.html`, `portfolio.html`, `method.html`, `success.html`, `about.html`, `blog.html`, `contact.html`
- **Admin CMS (`admin.html`):** Server-side authenticated (`scrypt` salted hash + `HttpOnly` session cookie)
  - Add / Edit / Delete / Reorder / Feature portfolio projects (`data/portfolio.json`)
  - Drag & drop image uploads (`uploads/`)
  - Edit live Website Stats (`data/stats.json`) synced across Home, Services & About Us
  - Change Admin Username/Password from inside the dashboard
  - Export / Import `portfolio.json`
- **Visual & SEO:**
  - Interactive 3D Hero wireframe orb, 3D rotating globe, 3D tilt/spotlight cards, custom purple/cyan cursor, smooth inertia scroll & scroll-reveal (`js/fx3d.js`)
  - Full SEO tags (`title`, `description`, `canonical`, Open Graph, Twitter Cards, JSON-LD), `robots.txt`, and `sitemap.xml`
  - `admin.html` marked `noindex, nofollow` and zero public admin links on the main website

## Security Note
- `data/admin_auth.json` stores only a salted `scrypt` password hash (blocked over HTTP via `server.py`).
- Before deploying publicly, update your admin password from inside `admin.html` and put the site behind HTTPS (e.g., Nginx / Caddy / Reverse Proxy).
