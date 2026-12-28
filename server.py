import base64
import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import time
from http.cookies import SimpleCookie
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, "data")
DATA_FILE = os.path.join(DATA_DIR, "portfolio.json")
STATS_FILE = os.path.join(DATA_DIR, "stats.json")
AUTH_FILE = os.path.join(DATA_DIR, "admin_auth.json")
UPLOADS_DIR = os.path.join(ROOT, "uploads")
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOADS_DIR, exist_ok=True)

SESSION_COOKIE = "ms_admin_session"
SESSION_TTL = 12 * 3600  # 12 hours
SESSIONS = {}  # token -> {"username": str, "exp": float}
LOGIN_ATTEMPTS = {}  # ip -> [timestamps]
MAX_ATTEMPTS = 5
ATTEMPT_WINDOW = 60  # seconds


def hash_password(password, salt_bytes):
    return hashlib.scrypt(password.encode("utf-8"), salt=salt_bytes, n=16384, r=8, p=1).hex()


def load_auth():
    if not os.path.exists(AUTH_FILE):
        return None
    with open(AUTH_FILE, "r", encoding="utf-8") as f:
        return json.load(f)


def save_auth(username, new_password):
    salt = secrets.token_bytes(16)
    data = {
        "username": username,
        "salt": salt.hex(),
        "hash": hash_password(new_password, salt),
    }
    with open(AUTH_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, indent=2)


def verify_credentials(username, password):
    auth = load_auth()
    if not auth:
        return False
    user_ok = hmac.compare_digest(username.strip(), auth.get("username", ""))
    salt = bytes.fromhex(auth["salt"])
    calc = hash_password(password, salt)
    pass_ok = hmac.compare_digest(calc, auth["hash"])
    return user_ok and pass_ok


def is_rate_limited(ip):
    now = time.time()
    recent = [t for t in LOGIN_ATTEMPTS.get(ip, []) if now - t < ATTEMPT_WINDOW]
    LOGIN_ATTEMPTS[ip] = recent
    return len(recent) >= MAX_ATTEMPTS


def record_failed_attempt(ip):
    LOGIN_ATTEMPTS.setdefault(ip, []).append(time.time())


def clean_sessions():
    now = time.time()
    expired = [tok for tok, info in SESSIONS.items() if info["exp"] < now]
    for tok in expired:
        SESSIONS.pop(tok, None)


class MahiSparkHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def _get_session(self):
        clean_sessions()
        raw_cookie = self.headers.get("Cookie", "")
        if not raw_cookie:
            return None, None
        c = SimpleCookie()
        try:
            c.load(raw_cookie)
        except Exception:
            return None, None
        morsel = c.get(SESSION_COOKIE)
        if not morsel:
            return None, None
        tok = morsel.value
        info = SESSIONS.get(tok)
        if not info:
            return None, None
        return tok, info

    def _send_json(self, code, payload, extra_headers=None):
        body = json.dumps(payload, indent=2, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        if extra_headers:
            for k, v in extra_headers.items():
                self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length > 25 * 1024 * 1024:
            raise ValueError("Payload too large")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        # Never expose auth credentials file or raw server.py over HTTP
        if path.startswith("/data/admin_auth") or path in ("/server.py", "/start.bat"):
            return self._send_json(403, {"error": "Forbidden"})
        if path == "/api/health":
            return self._send_json(200, {"ok": True})
        if path == "/api/auth/status":
            _, info = self._get_session()
            return self._send_json(200, {
                "authenticated": bool(info),
                "username": info["username"] if info else None,
            })
        if path == "/api/portfolio":
            if os.path.exists(DATA_FILE):
                with open(DATA_FILE, "r", encoding="utf-8") as f:
                    return self._send_json(200, json.load(f))
            return self._send_json(200, [])
        if path == "/api/stats":
            if os.path.exists(STATS_FILE):
                with open(STATS_FILE, "r", encoding="utf-8") as f:
                    return self._send_json(200, json.load(f))
            return self._send_json(200, [])
        return super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        ip = self.client_address[0]

        if path == "/api/login":
            if is_rate_limited(ip):
                return self._send_json(429, {"error": "Too many failed attempts. Try again in 1 minute."})
            try:
                body = self._read_json()
                username = str(body.get("username", ""))
                password = str(body.get("password", ""))
            except Exception:
                return self._send_json(400, {"error": "Invalid request"})
            if not verify_credentials(username, password):
                record_failed_attempt(ip)
                return self._send_json(401, {"error": "Invalid username or password."})
            LOGIN_ATTEMPTS.pop(ip, None)
            tok = secrets.token_urlsafe(32)
            SESSIONS[tok] = {"username": username.strip(), "exp": time.time() + SESSION_TTL}
            cookie = f"{SESSION_COOKIE}={tok}; HttpOnly; SameSite=Lax; Path=/; Max-Age={SESSION_TTL}"
            return self._send_json(200, {"ok": True, "username": username.strip()}, {"Set-Cookie": cookie})

        if path == "/api/logout":
            tok, _ = self._get_session()
            if tok:
                SESSIONS.pop(tok, None)
            cookie = f"{SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"
            return self._send_json(200, {"ok": True}, {"Set-Cookie": cookie})

        if path == "/api/auth/change-password":
            _, info = self._get_session()
            if not info:
                return self._send_json(401, {"error": "Authentication required."})
            try:
                body = self._read_json()
                current_pw = str(body.get("currentPassword", ""))
                new_user = str(body.get("newUsername", info["username"])).strip() or info["username"]
                new_pw = str(body.get("newPassword", ""))
            except Exception:
                return self._send_json(400, {"error": "Invalid request"})
            if not verify_credentials(info["username"], current_pw):
                return self._send_json(401, {"error": "Current password is incorrect."})
            if len(new_pw) < 6:
                return self._send_json(400, {"error": "New password must be at least 6 characters."})
            save_auth(new_user, new_pw)
            info["username"] = new_user
            return self._send_json(200, {"ok": True, "username": new_user})

        if path == "/api/portfolio":
            _, info = self._get_session()
            if not info:
                return self._send_json(401, {"error": "Admin login required to modify portfolio."})
            try:
                data = self._read_json()
                if not isinstance(data, list):
                    return self._send_json(400, {"error": "Expected array"})
                with open(DATA_FILE, "w", encoding="utf-8") as f:
                    json.dump(data, f, indent=2, ensure_ascii=False)
                return self._send_json(200, {"ok": True, "count": len(data)})
            except Exception as e:
                return self._send_json(400, {"error": str(e)})

        if path == "/api/stats":
            _, info = self._get_session()
            if not info:
                return self._send_json(401, {"error": "Admin login required to modify stats."})
            try:
                data = self._read_json()
                if not isinstance(data, list) or not data:
                    return self._send_json(400, {"error": "Expected non-empty array of stats"})
                cleaned = []
                for item in data[:12]:
                    cleaned.append({
                        "value": float(item.get("value", 0)),
                        "suffix": str(item.get("suffix", ""))[:12],
                        "label": str(item.get("label", "")).strip()[:32] or "Stat",
                    })
                with open(STATS_FILE, "w", encoding="utf-8") as f:
                    json.dump(cleaned, f, indent=2, ensure_ascii=False)
                return self._send_json(200, {"ok": True, "count": len(cleaned)})
            except Exception as e:
                return self._send_json(400, {"error": str(e)})

        if path == "/api/upload":
            _, info = self._get_session()
            if not info:
                return self._send_json(401, {"error": "Admin login required to upload images."})
            try:
                payload = self._read_json()
                data_url = payload.get("dataUrl", "")
                raw_name = payload.get("filename", "image.png")
                m = re.match(r"^data:(image/[a-zA-Z0-9+.-]+);base64,(.+)$", data_url)
                if not m:
                    return self._send_json(400, {"error": "Invalid image data"})
                mime, b64 = m.group(1), m.group(2)
                ext = mimetypes.guess_extension(mime) or os.path.splitext(raw_name)[1] or ".png"
                if ext == ".jpe":
                    ext = ".jpg"
                safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "-", os.path.splitext(os.path.basename(raw_name))[0]).strip("-") or "img"
                fname = f"{safe_stem}-{int(time.time())}{ext}"
                out_path = os.path.join(UPLOADS_DIR, fname)
                with open(out_path, "wb") as f:
                    f.write(base64.b64decode(b64))
                return self._send_json(200, {"ok": True, "path": f"uploads/{fname}"})
            except Exception as e:
                return self._send_json(400, {"error": str(e)})

        return self._send_json(404, {"error": "Not found"})

    def log_message(self, format, *args):
        print(f"[MahiSpark] {self.address_string()} - {format % args}")


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    server = ThreadingHTTPServer(("127.0.0.1", port), MahiSparkHandler)
    print(f"\n  MahiSpark Site running at: http://localhost:{port}")
    print(f"  Admin Login:               http://localhost:{port}/admin.html")
    print("  Press Ctrl+C to stop.\n")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
