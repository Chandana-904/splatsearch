# CUDA worker

Remote photo trainer for Splat Search. The grok.me preview has no CUDA. Run this on a GPU machine you control. If the site is HTTPS, the worker URL must be HTTPS too (a tunnel is fine) or the browser blocks it.

`GET /health` sets `cuda: true` **only** when PyTorch sees a GPU. It never hard-codes true.

| Machine | `version` | What Train does |
| --- | --- | --- |
| No GPU | `0.2.0-cpu-points` | Decodes the photos and builds a soft splat (room or relief). Not photometric 3DGS. |
| GPU, no COLMAP | `0.2.0-cuda` | Same photo splat. CUDA is reported, but there is nothing to densify with gsplat until COLMAP is installed. |
| COLMAP installed | either | `feature_extractor` + `exhaustive_matcher` + `mapper`, then soft Gaussians from `points3D`. Thin captures return `status: "error"`. |
| CUDA + gsplat + COLMAP cameras | `0.2.0-cuda` | Short gsplat refine on top of the COLMAP points. If that import or step fails, the point splat is still returned. |

SAM and OpenCLIP are not in this pass. The browser bakes the language field when the splat loads. The job still walks the stages `Upload`, `COLMAP/SfM`, `densify`, `SAM+CLIP`, `Language splat`.

There is no placeholder splat. A successful artifact is 32-byte antimatter15 records (xyz, linear scale, rgba, quat wxyz) and should be well above a few hundred Gaussians.

## Run on the machine you control

From this folder (`server/cuda-worker` after you unzip it):

```bash
py -m pip install -r requirements.txt
py -m uvicorn main:app --host 127.0.0.1 --port 8091
```

PowerShell, same folder, if `python` points at a different install than `pip`:

```powershell
py -m pip install -r requirements.txt
py -m uvicorn main:app --host 127.0.0.1 --port 8091
```

Leave that window open. `http://127.0.0.1:8091/health` should show `"ok": true`. In the app library set Worker URL to `http://127.0.0.1:8091` and press **Test connection**.

Optional env:

| Variable | Default | Meaning |
| --- | --- | --- |
| `WORKER_TOKEN` | empty | If set, every route including `/health` requires `Authorization: Bearer …`. |
| `WORK_ROOT` | `/tmp/splatsearch-jobs` | Job images and `artifact.splat` live in `{WORK_ROOT}/{jobId}/`. |
| port | `8091` | Change the uvicorn `--port` and the URL in the app together. |

## COLMAP

Install COLMAP so it is on `PATH` (`colmap -h` works). The worker then runs, in the job directory:

```text
colmap feature_extractor
colmap exhaustive_matcher
colmap mapper
colmap model_converter --output_type TXT
```

GPU flags are on only when `torch.cuda.is_available()` is true. A capture that registers fewer than 2 images, or fewer than 80 points, fails with a readable error instead of a fake scene.

## CUDA image

The shipped `Dockerfile` is the CPU photo-points image. On an NVIDIA box, a starting point:

```dockerfile
FROM nvidia/cuda:12.4.1-cudnn-runtime-ubuntu22.04
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-venv colmap libglib2.0-0 \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt main.py train.py ./
RUN pip3 install --no-cache-dir -r requirements.txt \
    && pip3 install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cu124 \
    && pip3 install --no-cache-dir gsplat
ENV WORK_ROOT=/data/jobs WORKER_TOKEN=
EXPOSE 8091
CMD ["python3", "-m", "uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8091"]
```

```bash
docker build -t splat-search-worker -f Dockerfile.cuda .
docker run --rm --gpus all -p 8091:8091 -e WORKER_TOKEN=secret -e WORK_ROOT=/data/jobs splat-search-worker
```

That CUDA Dockerfile is a recipe, not a file in this folder. Do not expect the slim CPU image to report `cuda: true`.

## API

| Method | Path | Body / response |
| --- | --- | --- |
| GET | `/health` | `{ "ok": true, "cuda": false, "version": "0.2.0-cpu-points" }` |
| POST | `/v1/jobs` | multipart `images` (one part per photo) and optional `name` → `{ "jobId" }` |
| GET | `/v1/jobs/{id}` | `{ status, stage, progress, error?, artifactUrl? }` status is `queued`, `running`, `done`, or `error` |
| GET | `/v1/jobs/{id}/artifact.splat` | trained splat bytes once `status` is `done` |
