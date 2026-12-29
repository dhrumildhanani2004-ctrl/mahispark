# MahiSpark — GitHub Pages Live Deploy Guide

This project is now ready for **GitHub Pages** (`dhrumildhanani2004-ctrl/mahispark`).

## What Is Excluded from Live Hosting (For Security)
- `data/admin_auth.json` (admin password hash — excluded in `.gitignore` and deployment workflow)
- `server.py`, `start.bat`, `admin.html` (local Python backend & admin panel — GitHub Pages hosts static sites only)

## How to Go Live
1. **Repo Visibility:** GitHub Free allows GitHub Pages on **Public** repos (GitHub Pro allows Private repos too).
   - Repo → **Settings** → **General** → **Danger Zone** → *Change visibility* (if needed).
2. **Enable GitHub Pages:**
   - Repo → **Settings** → **Pages** → **Build and deployment** → Source: **`GitHub Actions`**.
3. **Every push to `main`** automatically runs `.github/workflows/deploy.yml` and deploys the live site!
   - Preview URL: `https://dhrumildhanani2004-ctrl.github.io/mahispark/`
4. **Optional Custom Domain (`mahispark.com`):**
   - Repo → **Settings** → **Pages** → **Custom domain** → enter `mahispark.com` and point DNS:
     - `A` records: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
     - `CNAME` (`www`): `dhrumildhanani2004-ctrl.github.io`

## How to Update Portfolio or Stats on the Live Site
- **Option A (Fastest on GitHub):** Edit `data/portfolio.json` or `data/stats.json` directly on GitHub → Commit → Auto-deploys in ~20 seconds!
- **Option B (Local Admin Panel):** Run `start.bat`, edit everything visually at `http://localhost:8080/admin.html`, then commit & push `data/` + `uploads/` to GitHub.
