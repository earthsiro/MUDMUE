"""
แยกเพลงเป็นแทร็กกลอง / เสียงร้อง ด้วย Demucs (htdemucs) — ทำงานเบื้องหลังทีละเพลง

ทำไมต้องแยก: ตัวสร้างโน้ตในเบราว์เซอร์ต้องรู้ว่า "ความรัว" มาจากกลอง (ควรเป็นโน้ตรัวสลับช่อง)
หรือจากเสียงร้อง (ควรเป็นโน้ตตามพยางค์ / ย้ำช่องเดิมเมื่อร้องคำเดิมซ้ำ) ซึ่งดูจากเสียงที่ผสมกันแล้วแยกไม่ออก

ผลลัพธ์: cache/<id>.drums.flac และ cache/<id>.vocals.flac (mono 22050 Hz — พอสำหรับวิเคราะห์ ไม่ได้เอาไว้ฟัง)
ใช้ FLAC ไม่ใช่ AAC เพราะ AAC มีช่วงเงียบหัวไฟล์ (priming) ทำให้เวลาคลาดจากเพลงหลักได้หลายสิบ ms
ไม่ได้ติดตั้ง demucs → server ยังทำงานได้ปกติ แค่ไม่มีแทร็กแยก (หน้าเว็บถอยไปใช้เพลงผสมแบบเดิม)

ติดตั้ง:  pip install -r requirements-stems.txt
"""

from __future__ import annotations

import os

# Windows ทั่วไปสร้าง symlink ไม่ได้ — huggingface_hub (ที่ demucs ใช้โหลดโมเดล) จะเตือนยาวทุกครั้ง ทั้งที่ใช้งานได้ปกติ
os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")

import json
import queue
import subprocess
import threading
import time
import traceback
from pathlib import Path
from typing import Callable

STEM_NAMES = ("drums", "vocals")
MODEL_NAME = "htdemucs"
MODEL_RATE = 44100

try:
    import numpy as np
    import torch
    from demucs.apply import apply_model
    from demucs.pretrained import get_model

    AVAILABLE = True
    IMPORT_ERROR = ""
except Exception as e:  # noqa: BLE001 — ไม่มี demucs ก็แค่ปิดฟีเจอร์นี้
    AVAILABLE = False
    IMPORT_ERROR = f"{type(e).__name__}: {e}"

try:
    import imageio_ffmpeg

    FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()
except Exception:  # noqa: BLE001
    FFMPEG = "ffmpeg"


def stem_path(cache: Path, track_id: str, name: str) -> Path:
    return cache / f"{track_id}.{name}.flac"


def has_stems(cache: Path, track_id: str) -> bool:
    return all(stem_path(cache, track_id, n).is_file() for n in STEM_NAMES)


def device_name() -> str:
    if not AVAILABLE:
        return "none"
    return "cuda" if torch.cuda.is_available() else "cpu"


# ---------------------------------------------------------------------------
# ffmpeg
# ---------------------------------------------------------------------------


def decode_stereo(path: Path) -> "np.ndarray":
    """อ่านไฟล์เสียงเป็น float32 shape (2, n) ที่ 44100 Hz"""
    proc = subprocess.run(
        [FFMPEG, "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "2", "-ar", str(MODEL_RATE), "-"],
        capture_output=True,
        check=True,
    )
    data = np.frombuffer(proc.stdout, dtype=np.float32)
    return data.reshape(-1, 2).T.copy()


def encode_mono(samples: "np.ndarray", out: Path) -> None:
    """เขียน mono float32 (44100 Hz) เป็น FLAC 22050 Hz — เขียนไฟล์ชั่วคราวก่อนแล้วค่อยเปลี่ยนชื่อ กันไฟล์ครึ่ง ๆ"""
    tmp = out.with_suffix(".tmp.flac")
    subprocess.run(
        [
            FFMPEG, "-v", "error", "-y",
            "-f", "f32le", "-ar", str(MODEL_RATE), "-ac", "1", "-i", "-",
            "-ar", "22050", "-sample_fmt", "s16", "-c:a", "flac", str(tmp),
        ],
        input=np.ascontiguousarray(samples, dtype=np.float32).tobytes(),
        check=True,
    )
    tmp.replace(out)


# ---------------------------------------------------------------------------
# Separation
# ---------------------------------------------------------------------------

_model = None


def _get_model():
    global _model
    if _model is None:
        print(f"[stems] โหลดโมเดล {MODEL_NAME} (ครั้งแรกจะดาวน์โหลด ~80 MB)")
        _model = get_model(MODEL_NAME)
        _model.eval()
    return _model


def separate(audio: Path, cache: Path, track_id: str) -> None:
    model = _get_model()
    device = device_name()
    wav = torch.from_numpy(decode_stereo(audio))
    # ปรับระดับเสียงแบบเดียวกับ CLI ของ demucs
    ref = wav.mean(0)
    mean, std = ref.mean(), ref.std() + 1e-8
    with torch.no_grad():
        out = apply_model(
            model,
            ((wav - mean) / std)[None],
            device=device,
            split=True,
            overlap=0.25,
            progress=False,
        )[0]
    out = out * std + mean
    for name in STEM_NAMES:
        idx = model.sources.index(name)
        encode_mono(out[idx].mean(0).cpu().numpy(), stem_path(cache, track_id, name))


# ---------------------------------------------------------------------------
# Background queue
# ---------------------------------------------------------------------------


class StemWorker:
    """คิวแยกเสียงทีละเพลง — สถานะ: pending / processing / ready / failed / unavailable"""

    def __init__(self, cache: Path, audio_of: Callable[[str], Path | None]):
        self.cache = cache
        self.audio_of = audio_of
        self.jobs: "queue.Queue[str]" = queue.Queue()
        self.state: dict[str, str] = {}
        self.lock = threading.Lock()
        if AVAILABLE:
            threading.Thread(target=self._run, daemon=True, name="stems").start()

    # --- สถานะ --------------------------------------------------------------

    def _error_path(self, track_id: str) -> Path:
        return self.cache / f"{track_id}.stems-error.json"

    def status(self, track_id: str) -> str:
        if has_stems(self.cache, track_id):
            return "ready"
        if not AVAILABLE:
            return "unavailable"
        with self.lock:
            s = self.state.get(track_id)
        if s:
            return s
        return "failed" if self._error_path(track_id).exists() else "none"

    def enqueue(self, track_id: str, retry: bool = False) -> str:
        if not AVAILABLE or has_stems(self.cache, track_id):
            return self.status(track_id)
        if retry:
            self._error_path(track_id).unlink(missing_ok=True)
        elif self._error_path(track_id).exists():
            return "failed"
        with self.lock:
            if self.state.get(track_id) in ("pending", "processing"):
                return self.state[track_id]
            self.state[track_id] = "pending"
        self.jobs.put(track_id)
        return "pending"

    # --- worker -------------------------------------------------------------

    def _run(self) -> None:
        while True:
            track_id = self.jobs.get()
            audio = self.audio_of(track_id)
            if audio is None:  # ถูกลบไประหว่างรอคิว
                with self.lock:
                    self.state.pop(track_id, None)
                continue
            with self.lock:
                self.state[track_id] = "processing"
            started = time.time()
            print(f"[stems] กำลังแยกเสียง {track_id} ({device_name()})")
            try:
                separate(audio, self.cache, track_id)
                print(f"[stems] เสร็จ {track_id} ใน {time.time() - started:.0f} วิ")
            except Exception as e:  # noqa: BLE001
                traceback.print_exc()
                self._error_path(track_id).write_text(
                    json.dumps({"error": f"{type(e).__name__}: {e}"}, ensure_ascii=False), encoding="utf-8"
                )
            finally:
                with self.lock:
                    self.state.pop(track_id, None)
