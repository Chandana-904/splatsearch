"""Splat Search CUDA worker.

HTTP contract (do not rename keys):

    GET  /health → { ok, cuda, version }
    POST /v1/jobs  multipart images + optional name → { jobId }
    GET  /v1/jobs/{id} → { status, stage, progress, error?, artifactUrl? }
    GET  /v1/jobs/{id}/artifact.splat → antimatter15 .splat bytes

``cuda`` is true only when torch is installed and ``torch.cuda.is_available()``.
Version ``0.2.0-cpu-points`` means photos still train without a GPU (photo
points, not photometric 3DGS). Version ``0.2.0-cuda`` means a GPU is visible;
COLMAP and gsplat run when they are installed.

Stages, in order: Upload, COLMAP/SfM, densify, SAM+CLIP, Language splat.
SAM+CLIP is a no-op this pass. The browser bakes language on import.
"""

from __future__ import annotations

import os
import threading
import uuid
from pathlib import Path

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response

from train import TrainError, train_capture

WORK_ROOT = Path(os.environ.get("WORK_ROOT", "/tmp/splatsearch-jobs"))
TOKEN = os.environ.get("WORKER_TOKEN", "").strip()
STAGES = ["Upload", "COLMAP/SfM", "densify", "SAM+CLIP", "Language splat"]
MAX_FILE_BYTES = 25 * 1024 * 1024
MAX_TOTAL_BYTES = 80 * 1024 * 1024

app = FastAPI(title="Splat Search CUDA worker")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

_LOCK = threading.Lock()
_JOBS: dict[str, dict[str, object]] = {}


def cuda_available() -> bool:
    try:
        import torch  # type: ignore
    except Exception:
        return False
    return bool(torch.cuda.is_available())


def version() -> str:
    return "0.2.0-cuda" if cuda_available() else "0.2.0-cpu-points"


def check_auth(authorization: str | None) -> None:
    if not TOKEN:
        return
    if authorization != f"Bearer {TOKEN}":
        raise HTTPException(status_code=401, detail="Unauthorized")


def _set(job_id: str, **fields: object) -> None:
    with _LOCK:
        job = _JOBS.get(job_id)
        if job is None:
            return
        if job.get("status") in {"error", "done"} and fields.get("status") not in {"error", "done"}:
            return
        job.update(fields)


def _safe_name(raw: str, index: int) -> str:
    suffix = Path(raw or "").suffix.lower()
    if suffix not in {".jpg", ".jpeg", ".png", ".webp", ".bmp", ".tif", ".tiff"}:
        suffix = ".jpg"
    return f"img_{index:03d}{suffix}"


def _train(job_id: str, job_dir: Path) -> None:
    cuda = cuda_available()

    def report(stage: str, progress: float) -> None:
        if stage not in STAGES:
            stage = "densify"
        print(f"[worker] {job_id} {stage} {progress:.0%}", flush=True)
        _set(job_id, status="running", stage=stage, progress=progress)

    try:
        artifact, count, method = train_capture(job_dir, report, cuda)
        print(f"[worker] {job_id} done {method} gaussians={count} bytes={artifact.stat().st_size}", flush=True)
        _set(
            job_id,
            status="done",
            stage=STAGES[-1],
            progress=1.0,
            error=None,
            artifact=str(artifact),
            count=count,
            method=method,
        )
    except TrainError as exc:
        print(f"[worker] {job_id} error {exc}", flush=True)
        _set(job_id, status="error", stage="COLMAP/SfM", progress=1.0, error=str(exc))
    except Exception as exc:
        print(f"[worker] {job_id} error {exc}", flush=True)
        _set(job_id, status="error", stage="densify", progress=1.0, error=f"Training failed. {exc}"[:400])


@app.get("/health")
def health(authorization: str | None = Header(default=None)) -> dict[str, object]:
    check_auth(authorization)
    return {"ok": True, "cuda": cuda_available(), "version": version()}


@app.post("/v1/jobs")
async def create_job(
    images: list[UploadFile] = File(...),
    name: str = Form(default="capture"),
    authorization: str | None = Header(default=None),
) -> dict[str, str]:
    check_auth(authorization)
    if not images:
        raise HTTPException(status_code=400, detail="images required")
    job_id = uuid.uuid4().hex[:12]
    job_dir = WORK_ROOT / job_id
    image_dir = job_dir / "images"
    image_dir.mkdir(parents=True, exist_ok=True)
    total = 0
    saved = 0
    for image in images:
        blob = await image.read()
        if not blob:
            continue
        if len(blob) > MAX_FILE_BYTES:
            raise HTTPException(status_code=400, detail="A photo is over 25 MB.")
        total += len(blob)
        if total > MAX_TOTAL_BYTES:
            raise HTTPException(status_code=400, detail="Upload is over 80 MB.")
        (image_dir / _safe_name(image.filename or "", saved)).write_bytes(blob)
        saved += 1
    if saved == 0:
        raise HTTPException(status_code=400, detail="images required")
    with _LOCK:
        _JOBS[job_id] = {
            "id": job_id,
            "name": name or "capture",
            "status": "queued",
            "stage": "Upload",
            "progress": 0.02,
            "error": None,
            "dir": str(job_dir),
        }
    threading.Thread(target=_train, args=(job_id, job_dir), daemon=True).start()
    return {"jobId": job_id}


@app.get("/v1/jobs/{job_id}")
def get_job(job_id: str, authorization: str | None = Header(default=None)) -> dict[str, object]:
    check_auth(authorization)
    with _LOCK:
        job = _JOBS.get(job_id)
        if job is None:
            raise HTTPException(status_code=404, detail="unknown job")
        status = str(job["status"])
        stage = str(job["stage"])
        progress = float(job["progress"])
        error = job.get("error")
    body: dict[str, object] = {"status": status, "stage": stage, "progress": progress}
    if status == "error":
        body["error"] = str(error or "Training failed.")
    if status == "done":
        body["artifactUrl"] = f"/v1/jobs/{job_id}/artifact.splat"
        body["progress"] = 1.0
    return body


@app.get("/v1/jobs/{job_id}/artifact.splat")
def artifact(job_id: str, authorization: str | None = Header(default=None)) -> Response:
    check_auth(authorization)
    with _LOCK:
        job = _JOBS.get(job_id)
    if job is None:
        raise HTTPException(status_code=404, detail="unknown job")
    if job.get("status") != "done":
        raise HTTPException(status_code=409, detail="artifact not ready")
    path = Path(str(job.get("artifact") or ""))
    if not path.is_file():
        raise HTTPException(status_code=404, detail="artifact missing")
    name = str(job.get("name") or "capture").replace('"', "")
    return Response(
        content=path.read_bytes(),
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="{name}.splat"'},
    )
