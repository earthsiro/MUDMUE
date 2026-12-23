"""
MUDMUE Jim beat-server — ตัวช่วยโหลดเพลงจาก YouTube สำหรับเกม MUDMUE Jim (จิ้ม)

รันในเครื่องตัวเองเท่านั้น (ฟังที่ 127.0.0.1) ไม่ได้ deploy ไปกับเว็บ
หน้าที่มีแค่: รับลิงก์ YouTube → yt-dlp โหลดเสียง + รูปปกมาเก็บใน ./cache → ส่งไฟล์ให้หน้าเว็บ
ถ้าติดตั้ง demucs ไว้ (requirements-stems.txt) จะแยกแทร็กกลอง/เสียงร้องเบื้องหลังให้ด้วย (ดู stems.py)
การวิเคราะห์จังหวะและสร้างโน้ตทำในเบราว์เซอร์ทั้งหมด

ใช้งาน:
    python server.py                                  # พอร์ต 8765
    python server.py --cookies-from-browser firefox   # ใช้ account ที่ login ไว้ในเบราว์เซอร์

API:
    GET    /api/health
    GET    /api/tracks
    POST   /api/tracks              {"url": "https://youtu.be/..."}
    GET    /api/tracks/<id>
    GET    /api/tracks/<id>/audio
    GET    /api/tracks/<id>/cover
    GET    /api/tracks/<id>/stems/<drums|vocals>
    POST   /api/tracks/<id>/stems   แยกเสียงใหม่ (เช่นครั้งก่อนล้มเหลว)
    DELETE /api/tracks/<id>
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import threading
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

try:
    import yt_dlp
except ImportError:  # pragma: no cover
    sys.exit("ยังไม่ได้ติดตั้ง yt-dlp — รัน: pip install -r requirements.txt")

import stems

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / "cache"
ID_RE = re.compile(r"^[A-Za-z0-9_-]{6,32}$")
YOUTUBE_HOSTS = {"youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtu.be"}

# หน้าเว็บที่เรียก server นี้ได้ — localhost ทุกพอร์ตอนุญาตอยู่แล้ว เพิ่มเองได้ด้วย --allow-origin
ALLOWED_ORIGINS = {"https://earthsiro.github.io"}
LOCAL_ORIGIN_RE = re.compile(r"^http://(localhost|127\.0\.0\.1)(:\d+)?$")

AUDIO_TYPES = {".m4a": "audio/mp4", ".mp4": "audio/mp4", ".webm": "audio/webm", ".opus": "audio/ogg", ".mp3": "audio/mpeg"}
COVER_TYPES = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}

download_lock = threading.Lock()
COOKIES_BROWSER: str | None = None
STEMS: stems.StemWorker | None = None


# ---------------------------------------------------------------------------
# Cache
# ---------------------------------------------------------------------------


def meta_path(track_id: str) -> Path:
    return CACHE / f"{track_id}.json"


def load_meta(track_id: str) -> dict | None:
    path = meta_path(track_id)
    if not path.exists():
        return None
    try:
        meta = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None
    if not (CACHE / meta.get("audioFile", "")).is_file():
        return None
    return meta


def public_meta(meta: dict) -> dict:
    return {
        "id": meta["id"],
        "title": meta.get("title", meta["id"]),
        "artist": meta.get("artist", ""),
        "duration": meta.get("duration") or 0,
        "hasCover": bool(meta.get("coverFile")) and (CACHE / meta["coverFile"]).is_file(),
        "sourceUrl": meta.get("sourceUrl"),
        "addedAt": meta.get("addedAt", ""),
        "stems": STEMS.status(meta["id"]) if STEMS else "unavailable",
    }


def audio_file_of(track_id: str) -> Path | None:
    meta = load_meta(track_id)
    return CACHE / meta["audioFile"] if meta else None


def list_tracks() -> list[dict]:
    tracks = []
    for path in CACHE.glob("*.json"):
        meta = load_meta(path.stem)
        if meta:
            tracks.append(public_meta(meta))
    tracks.sort(key=lambda t: t["addedAt"], reverse=True)
    return tracks


def delete_track(track_id: str) -> bool:
    found = False
    # ทุกไฟล์ของเพลงนี้: <id>.json, <id>.m4a, <id>.cover.*, <id>.drums.flac, <id>.vocals.flac, ...
    for path in CACHE.glob(f"{track_id}.*"):
        path.unlink(missing_ok=True)
        found = True
    return found


# ---------------------------------------------------------------------------
# YouTube
# ---------------------------------------------------------------------------


def clean_artist(info: dict) -> str:
    artist = info.get("artist") or info.get("creator") or info.get("uploader") or info.get("channel") or ""
    return re.sub(r"\s*-\s*Topic$", "", str(artist)).strip()


def download_cover(info: dict, track_id: str) -> str | None:
    candidates = []
    if info.get("thumbnail"):
        candidates.append(info["thumbnail"])
    candidates.append(f"https://i.ytimg.com/vi/{track_id}/hqdefault.jpg")
    for url in candidates:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "mudmue-jim-beat-server"})
            with urllib.request.urlopen(req, timeout=15) as res:
                data = res.read()
                ctype = res.headers.get("Content-Type", "")
        except Exception:  # noqa: BLE001 — รูปปกไม่มีก็เล่นได้
            continue
        ext = next((e for e, t in COVER_TYPES.items() if t == ctype.split(";")[0].strip()), None)
        if ext is None:
            ext = Path(urlparse(url).path).suffix.lower() or ".jpg"
            if ext not in COVER_TYPES:
                ext = ".jpg"
        name = f"{track_id}.cover{ext}"
        (CACHE / name).write_bytes(data)
        return name
    return None


def fetch_track(url: str) -> dict:
    opts: dict = {
        # m4a โหลดได้ไฟล์เดียวไม่ต้องรวมด้วย ffmpeg และเบราว์เซอร์ทุกตัวเปิดได้
        "format": "bestaudio[ext=m4a]/bestaudio[acodec^=mp4a]/bestaudio",
        "outtmpl": str(CACHE / "%(id)s.%(ext)s"),
        "noplaylist": True,
        "quiet": True,
        "no_warnings": True,
        "noprogress": True,
    }
    if COOKIES_BROWSER:
        opts["cookiesfrombrowser"] = (COOKIES_BROWSER,)

    with yt_dlp.YoutubeDL(opts) as ydl:
        info = ydl.extract_info(url, download=False)
        if info.get("_type") in ("playlist", "multi_video"):
            raise ValueError("ยังไม่รองรับ playlist — ใส่ลิงก์เพลงทีละเพลง")
        track_id = info["id"]
        existing = load_meta(track_id)
        if existing:
            return public_meta(existing)
        info = ydl.process_ie_result(info, download=True)

    downloads = info.get("requested_downloads") or []
    filepath = Path(downloads[0]["filepath"]) if downloads else Path(ydl.prepare_filename(info))
    if not filepath.is_file():
        raise RuntimeError("yt-dlp บอกว่าโหลดเสร็จแต่หาไฟล์เสียงไม่เจอ")

    meta = {
        "id": track_id,
        "title": info.get("track") or info.get("title") or track_id,
        "artist": clean_artist(info),
        "duration": info.get("duration") or 0,
        "audioFile": filepath.name,
        "coverFile": download_cover(info, track_id),
        "sourceUrl": info.get("webpage_url") or url,
        "addedAt": datetime.now(timezone.utc).isoformat(),
    }
    meta_path(track_id).write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    return public_meta(meta)


def is_youtube_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
    except ValueError:
        return False
    return parsed.scheme in ("http", "https") and (parsed.hostname or "").lower() in YOUTUBE_HOSTS


# ---------------------------------------------------------------------------
# HTTP
# ---------------------------------------------------------------------------


class Handler(BaseHTTPRequestHandler):
    server_version = "MudmueJimBeatServer/1.0"

    # --- CORS ---------------------------------------------------------------

    def origin_allowed(self) -> bool:
        origin = self.headers.get("Origin")
        return origin is None or origin in ALLOWED_ORIGINS or bool(LOCAL_ORIGIN_RE.match(origin))

    def send_cors(self) -> None:
        origin = self.headers.get("Origin")
        if origin and self.origin_allowed():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            # Chrome: หน้า https สาธารณะเรียก localhost ต้องมี header นี้
            self.send_header("Access-Control-Allow-Private-Network", "true")

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204 if self.origin_allowed() else 403)
        self.send_cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    # --- responses ----------------------------------------------------------

    def send_json(self, status: int, body: object) -> None:
        data = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_cors()
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def send_error_json(self, status: int, message: str) -> None:
        self.send_json(status, {"error": message})

    def send_file(self, path: Path, content_type: str) -> None:
        size = path.stat().st_size
        self.send_response(200)
        self.send_cors()
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(size))
        self.send_header("Cache-Control", "private, max-age=86400")
        self.end_headers()
        with path.open("rb") as f:
            while chunk := f.read(256 * 1024):
                self.wfile.write(chunk)

    def route(self) -> tuple[str | None, str | None]:
        """คืน (track_id, sub) จาก /api/tracks/<id>[/<sub>[/<name>]] — sub รวม name ด้วย เช่น stems/drums"""
        parts = [p for p in urlparse(self.path).path.split("/") if p]
        if len(parts) >= 3 and parts[:2] == ["api", "tracks"]:
            track_id = parts[2]
            if not ID_RE.match(track_id):
                return "", None
            return track_id, "/".join(parts[3:]) if len(parts) > 3 else None
        return None, None

    # --- methods ------------------------------------------------------------

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path.rstrip("/")
        if path == "/api/health":
            return self.send_json(
                200,
                {
                    "ok": True,
                    "ytDlp": yt_dlp.version.__version__,
                    "cookies": COOKIES_BROWSER,
                    "stems": stems.device_name() if stems.AVAILABLE else "unavailable",
                },
            )
        if path == "/api/tracks":
            return self.send_json(200, list_tracks())

        track_id, sub = self.route()
        if track_id is None:
            return self.send_error_json(404, "ไม่พบ endpoint")
        if track_id == "":
            return self.send_error_json(400, "id ไม่ถูกต้อง")
        meta = load_meta(track_id)
        if meta is None:
            return self.send_error_json(404, "ไม่พบเพลงนี้ในเครื่อง")
        if sub is None:
            return self.send_json(200, public_meta(meta))
        if sub == "audio":
            file = CACHE / meta["audioFile"]
            return self.send_file(file, AUDIO_TYPES.get(file.suffix.lower(), "application/octet-stream"))
        if sub == "cover" and meta.get("coverFile") and (CACHE / meta["coverFile"]).is_file():
            file = CACHE / meta["coverFile"]
            return self.send_file(file, COVER_TYPES.get(file.suffix.lower(), "image/jpeg"))
        if sub.startswith("stems/") and sub[6:] in stems.STEM_NAMES:
            file = stems.stem_path(CACHE, track_id, sub[6:])
            if file.is_file():
                return self.send_file(file, "audio/flac")
            return self.send_error_json(404, "ยังแยกเสียงเพลงนี้ไม่เสร็จ")
        return self.send_error_json(404, "ไม่พบไฟล์")

    def do_POST(self) -> None:  # noqa: N802
        # กันเว็บอื่นแอบสั่งโหลดผ่าน "simple request" ที่ไม่ผ่าน preflight
        if not self.origin_allowed():
            return self.send_error_json(403, "origin นี้ไม่ได้รับอนุญาต")
        track_id, sub = self.route()
        if track_id and sub == "stems":
            if load_meta(track_id) is None:
                return self.send_error_json(404, "ไม่พบเพลงนี้ในเครื่อง")
            if STEMS is None or not stems.AVAILABLE:
                return self.send_error_json(503, f"ยังไม่ได้ติดตั้ง demucs ({stems.IMPORT_ERROR})")
            return self.send_json(200, {"stems": STEMS.enqueue(track_id, retry=True)})
        if urlparse(self.path).path.rstrip("/") != "/api/tracks":
            return self.send_error_json(404, "ไม่พบ endpoint")
        try:
            length = int(self.headers.get("Content-Length") or 0)
            body = json.loads(self.rfile.read(min(length, 64 * 1024)) or b"{}")
            url = str(body.get("url", "")).strip()
        except (ValueError, AttributeError):
            return self.send_error_json(400, "รูปแบบข้อมูลไม่ถูกต้อง")
        if not is_youtube_url(url):
            return self.send_error_json(400, "ต้องเป็นลิงก์ YouTube หรือ YouTube Music")

        print(f"[jim] กำลังโหลด {url}")
        try:
            with download_lock:
                track = fetch_track(url)
        except ValueError as e:
            return self.send_error_json(400, str(e))
        except yt_dlp.utils.DownloadError as e:
            message = re.sub(r"\x1b\[[0-9;]*m", "", str(e)).replace("ERROR: ", "")
            print(f"[jim] โหลดไม่สำเร็จ: {message}")
            return self.send_error_json(502, f"yt-dlp: {message}")
        except Exception as e:  # noqa: BLE001
            print(f"[jim] error: {e!r}")
            return self.send_error_json(500, str(e))
        print(f"[jim] เสร็จ: {track['title']}")
        if STEMS:
            track["stems"] = STEMS.enqueue(track["id"])
        return self.send_json(200, track)

    def do_DELETE(self) -> None:  # noqa: N802
        if not self.origin_allowed():
            return self.send_error_json(403, "origin นี้ไม่ได้รับอนุญาต")
        track_id, sub = self.route()
        if not track_id or sub is not None:
            return self.send_error_json(404, "ไม่พบ endpoint")
        if not delete_track(track_id):
            return self.send_error_json(404, "ไม่พบเพลงนี้ในเครื่อง")
        return self.send_json(200, {"ok": True})

    def log_message(self, format: str, *args: object) -> None:  # noqa: A002
        # ปิด log ทุก request ให้เหลือแค่ข้อความ [jim] ที่สำคัญ
        pass


def main() -> None:
    global COOKIES_BROWSER, STEMS
    # ข้อความ log เป็นภาษาไทย — console บางแบบ (เช่นตอน pipe ออกไฟล์) ไม่ใช่ UTF-8 แล้วจะ error ทั้ง thread
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description="MUDMUE Jim beat-server")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--host", default="127.0.0.1", help="ใช้ 0.0.0.0 ถ้าจะให้เครื่องอื่นในวงแลนเข้าถึง")
    parser.add_argument(
        "--cookies-from-browser",
        metavar="BROWSER",
        help="ใช้ cookie YouTube จากเบราว์เซอร์ (firefox, chrome, edge, ...) — เช่นเพลงจำกัดอายุ/เฉพาะ Premium",
    )
    parser.add_argument("--allow-origin", action="append", default=[], help="origin ของหน้าเว็บที่อนุญาตเพิ่ม")
    args = parser.parse_args()

    COOKIES_BROWSER = args.cookies_from_browser
    ALLOWED_ORIGINS.update(args.allow_origin)
    CACHE.mkdir(exist_ok=True)
    STEMS = stems.StemWorker(CACHE, audio_file_of)

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"🎵 MUDMUE Jim beat-server — http://{args.host}:{args.port}")
    print(f"   yt-dlp {yt_dlp.version.__version__} · cache: {CACHE}")
    if COOKIES_BROWSER:
        print(f"   ใช้ cookie จาก {COOKIES_BROWSER}")
    if stems.AVAILABLE:
        # เพลงที่โหลดไว้ก่อนมีระบบแยกเสียง — ค่อย ๆ แยกให้เบื้องหลัง
        waiting = [t["id"] for t in list_tracks() if STEMS.enqueue(t["id"]) == "pending"]
        print(f"   แยกเสียงด้วย demucs ({stems.device_name()}) · รอคิว {len(waiting)} เพลง")
    else:
        print(f"   ไม่มีระบบแยกเสียง (ติดตั้ง: pip install -r requirements-stems.txt) — {stems.IMPORT_ERROR}")
    print("   กด Ctrl+C เพื่อปิด")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nปิด server แล้ว")


if __name__ == "__main__":
    main()
