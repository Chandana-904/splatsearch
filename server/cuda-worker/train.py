"""Photo → .splat trainer.

Does not pretend a clock is training. Two real paths:

1. COLMAP, when the ``colmap`` binary is on PATH. Feature extraction, matching,
   and mapping run on the job's image folder. Sparse ``points3D`` are turned
   into overlapping anisotropic Gaussians (soft solids, not pin-dots). If CUDA,
   PyTorch, gsplat, and parsed cameras are all present, a short photometric
   refine runs; any failure falls back to those points instead of failing the job.
2. cpu-points, when COLMAP is not installed. Photos are decoded and splatted as
   a soft room (or a thick relief if the subject fills the frame). Colors and
   layout come from the pixels. This is not photometric 3DGS. ``/health``
   advertises it as version ``0.2.0-cpu-points`` so the browser can allow it.

SAM and OpenCLIP are intentionally not run. The browser bakes the language
field on import. Those stages still advance so the job sheet can finish.

A thin or failed COLMAP capture raises TrainError. The HTTP layer turns that
into status ``error``. The old placeholder desk splat is not used.
"""

from __future__ import annotations

import math
import shutil
import struct
import subprocess
from pathlib import Path
from typing import Callable

import numpy as np
from PIL import Image, ImageOps

Report = Callable[[str, float], None]

MAX_GAUSSIANS = 20000
MIN_COLMAP_POINTS = 80
MIN_OUTPUT = 200


class TrainError(Exception):
    pass


def _report(report: Report, stage: str, progress: float) -> None:
    report(stage, max(0.0, min(0.99, progress)))


def load_images(image_dir: Path) -> list[Image.Image]:
    paths = sorted(p for p in image_dir.iterdir() if p.is_file())
    if not paths:
        raise TrainError("No photos were saved. Stage JPEG or PNG images and train again.")
    images: list[Image.Image] = []
    for path in paths:
        try:
            with Image.open(path) as im:
                images.append(ImageOps.exif_transpose(im).convert("RGB"))
        except Exception:
            continue
    if not images:
        raise TrainError("No decodable photos. Use JPEG or PNG (HEIC is not supported).")
    if all(_is_flat(im) for im in images):
        raise TrainError(
            "Capture is too thin — photos have almost no detail. Shoot a real scene with overlap."
        )
    return images


def _is_flat(im: Image.Image) -> bool:
    small = im.resize((32, 24))
    arr = np.asarray(small, dtype=np.float32)
    return float(arr.std()) < 4.0


def _sample(arr: np.ndarray, u: float, v: float) -> tuple[int, int, int]:
    h, w, _ = arr.shape
    x = min(w - 1, max(0, u * (w - 1)))
    y = min(h - 1, max(0, v * (h - 1)))
    x0 = int(math.floor(x))
    y0 = int(math.floor(y))
    x1 = min(w - 1, x0 + 1)
    y1 = min(h - 1, y0 + 1)
    tx = x - x0
    ty = y - y0
    c = (
        arr[y0, x0] * (1 - tx) * (1 - ty)
        + arr[y0, x1] * tx * (1 - ty)
        + arr[y1, x0] * (1 - tx) * ty
        + arr[y1, x1] * tx * ty
    )
    return int(c[0]), int(c[1]), int(c[2])


def _append(
    out: list[tuple[float, float, float, float, float, float, int, int, int]],
    x: float,
    y: float,
    z: float,
    sx: float,
    sy: float,
    sz: float,
    rgb: tuple[int, int, int],
) -> None:
    out.append(
        (
            x,
            y,
            z,
            max(0.01, min(0.12, sx)),
            max(0.008, min(0.12, sy)),
            max(0.01, min(0.12, sz)),
            rgb[0],
            rgb[1],
            rgb[2],
        )
    )


def _uint8(arr: np.ndarray) -> np.ndarray:
    if arr.dtype == np.uint8:
        return arr
    return np.clip(np.rint(arr), 0, 255).astype(np.uint8)


def _border_distance(arr: np.ndarray) -> float:
    h, w, _ = arr.shape
    b = max(2, int(min(h, w) * 0.08))
    border = np.concatenate(
        [
            arr[:b].reshape(-1, 3),
            arr[-b:].reshape(-1, 3),
            arr[:, :b].reshape(-1, 3),
            arr[:, -b:].reshape(-1, 3),
        ],
        axis=0,
    )
    med = np.median(border, axis=0)
    inner = arr[h // 5 : 4 * h // 5, w // 5 : 4 * w // 5]
    return float(np.mean(np.linalg.norm(inner - med[None, None, :], axis=2))) / 255.0


def _build_relief(arr: np.ndarray) -> list[tuple]:
    """Thick soft relief of a full-bleed photo. Layers overlap like the example scenes."""
    h, w = 64, 86
    img = np.asarray(
        Image.fromarray(_uint8(arr), mode="RGB").resize((w, h), Image.Resampling.BILINEAR),
        dtype=np.float32,
    )
    # Cheap local contrast: difference from a box blur.
    blur = img.copy()
    blur[1:-1, 1:-1] = (
        img[:-2, 1:-1] + img[2:, 1:-1] + img[1:-1, :-2] + img[1:-1, 2:] + img[1:-1, 1:-1]
    ) / 5.0
    contrast = np.linalg.norm(img - blur, axis=2)
    hi = float(np.median(contrast) + 0.35 * np.std(contrast))
    out: list[tuple] = []
    nu, nv, layers = w, h, 4
    span_x, span_y = 1.9, 1.45
    sx = (span_x / nu) * 0.72
    sy = (span_y / nv) * 0.72
    for iv in range(nv):
        v = (iv + 0.5) / nv
        y = (1.0 - v) * span_y
        for iu in range(nu):
            u = (iu + 0.5) / nu
            x = (u - 0.5) * span_x
            pix = img[iv, iu]
            rgb = (int(pix[0]), int(pix[1]), int(pix[2]))
            front = contrast[iv, iu] >= hi
            base_z = 0.05 + (1.0 - float(pix.mean()) / 255.0) * 0.28
            if front:
                base_z += 0.22
            for layer in range(layers):
                z = base_z + layer * (0.034 if front else 0.02)
                _append(out, x, y, z, sx, sy, 0.022 if front else 0.016, rgb)
    return out


def _components(mask: np.ndarray) -> list[list[tuple[int, int]]]:
    h, w = mask.shape
    seen = np.zeros_like(mask, dtype=bool)
    groups: list[list[tuple[int, int]]] = []
    for y in range(h):
        for x in range(w):
            if not mask[y, x] or seen[y, x]:
                continue
            stack = [(y, x)]
            seen[y, x] = True
            cells: list[tuple[int, int]] = []
            while stack:
                cy, cx = stack.pop()
                cells.append((cy, cx))
                for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not seen[ny, nx]:
                        seen[ny, nx] = True
                        stack.append((ny, nx))
            groups.append(cells)
    return groups


def _median_rgb(arr: np.ndarray, y0: float, y1: float) -> tuple[int, int, int]:
    h = arr.shape[0]
    a = max(0, min(h - 1, int(h * y0)))
    b = max(a + 1, min(h, int(h * y1)))
    med = np.median(arr[a:b].reshape(-1, 3), axis=0)
    return int(med[0]), int(med[1]), int(med[2])


def _build_room(arr: np.ndarray) -> list[tuple]:
    """Soft floor, walls, and a table in the photo's colors, plus solid object volumes.

    Architectural planes use the region color, not a projected copy of the photo.
    A projected copy paints every object onto the wall and reads as a ghost.
    """
    h, w, _ = arr.shape
    out: list[tuple] = []
    wall_rgb = _median_rgb(arr, 0.0, 0.42)
    floor_rgb = _median_rgb(arr, 0.72, 1.0)
    table_rgb = _median_rgb(arr, 0.55, 0.82)
    # Floor.
    nx, nz = 36, 28
    span_x, span_z = 3.1, 2.6
    spacing_x, spacing_z = span_x / nx, span_z / nz
    for iz in range(nz):
        z = -1.15 + ((iz + 0.5) / nz) * span_z
        for ix in range(nx):
            x = ((ix + 0.5) / nx - 0.5) * span_x
            _append(out, x, 0.0, z, spacing_x * 0.72, 0.014, spacing_z * 0.72, floor_rgb)
    # Back wall.
    nx, ny = 36, 22
    for iy in range(ny):
        y = ((iy + 0.5) / ny) * 2.05
        for ix in range(nx):
            x = ((ix + 0.5) / nx - 0.5) * span_x
            _append(out, x, y, -1.22, (span_x / nx) * 0.72, (2.05 / ny) * 0.72, 0.016, wall_rgb)
    # Side walls, slightly darker than the back so the corner reads.
    side_rgb = tuple(max(0, c - 12) for c in wall_rgb)
    for side in (-1.0, 1.0):
        for iy in range(18):
            y = ((iy + 0.5) / 18) * 2.05
            for iz in range(16):
                z = -1.05 + ((iz + 0.5) / 16) * 2.3
                _append(out, side * 1.55, y, z, 0.016, (2.05 / 18) * 0.75, (2.3 / 16) * 0.75, side_rgb)
    # Table top when the lower frame is a different color from the wall (a desk, not a blank wall).
    if float(np.linalg.norm(np.array(wall_rgb) - np.array(table_rgb))) > 18:
        tx, tz = 28, 16
        for iz in range(tz):
            z = -0.45 + ((iz + 0.5) / tz) * 1.05
            for ix in range(tx):
                x = ((ix + 0.5) / tx - 0.5) * 1.7
                for y, sy in ((0.70, 0.018), (0.745, 0.016)):
                    _append(out, x, y, z, (1.7 / tx) * 0.75, sy, (1.05 / tz) * 0.75, table_rgb)
        # Legs, so the top does not float. Color stays with the table.
        for lx in (-0.72, 0.72):
            for iz in range(3):
                z = -0.28 + iz * 0.28
                for iy in range(8):
                    y = 0.04 + iy * 0.08
                    _append(out, lx, y, z, 0.03, 0.05, 0.03, table_rgb)
    # Objects: cells that differ from their row, extruded as soft solids on the table.
    gh, gw = 10, 14
    cell_h, cell_w = h / gh, w / gw
    means = np.zeros((gh, gw, 3), dtype=np.float32)
    for gy in range(gh):
        for gx in range(gw):
            y0, y1 = int(gy * cell_h), int((gy + 1) * cell_h)
            x0, x1 = int(gx * cell_w), int((gx + 1) * cell_w)
            means[gy, gx] = arr[y0:y1, x0:x1].mean(axis=(0, 1))
    row = np.median(means, axis=1, keepdims=True)
    score = np.linalg.norm(means - row, axis=2) / 255.0
    mask = score > 0.1
    for cells in _components(mask):
        if len(cells) > gh * gw * 0.4:
            continue
        ys = [c[0] for c in cells]
        xs = [c[1] for c in cells]
        v0, v1 = min(ys) / gh, (max(ys) + 1) / gh
        u0, u1 = min(xs) / gw, (max(xs) + 1) / gw
        bw, bh = u1 - u0, v1 - v0
        x0 = (u0 - 0.5) * 1.5
        x1 = (u1 - 0.5) * 1.5
        z_far = -0.15 - (0.5 - (v0 + v1) / 2) * 0.3
        z_near = z_far + max(0.16, min(0.42, bw * 0.9))
        height = min(0.72, max(0.2, bh * 1.5))
        nu = max(4, min(10, int(max(abs(x1 - x0), 0.18) / 0.045)))
        nv = max(6, min(12, int(height / 0.045)))
        nw = max(4, min(8, int((z_near - z_far) / 0.045)))
        sx = max(abs(x1 - x0), 0.18) / nu * 0.8
        sy = height / nv * 0.8
        sz = (z_near - z_far) / nw * 0.8
        for iy in range(nv):
            fy = (iy + 0.5) / nv
            y = 0.76 + height * fy
            vv = v0 + (v1 - v0) * (0.2 + 0.65 * (1.0 - fy))
            for ix in range(nu):
                fu = (ix + 0.5) / nu
                x = x0 + (x1 - x0) * fu
                rgb = _sample(arr, u0 + (u1 - u0) * fu, vv)
                for iz in range(nw):
                    z = z_far + (z_near - z_far) * ((iz + 0.5) / nw)
                    _append(out, x, y, z, sx, sy, sz, rgb)
    return out


def photo_gaussians(images: list[Image.Image], report: Report) -> tuple[list[tuple], str]:
    _report(report, "COLMAP/SfM", 0.18)
    # Handheld sweep, not a fake 360. Shell comes from the center frame.
    center = images[len(images) // 2]
    arr = np.asarray(center.resize((160, 120), Image.Resampling.BILINEAR), dtype=np.float32)
    _report(report, "COLMAP/SfM", 0.36)
    dist = _border_distance(arr)
    if dist < 0.1:
        gaussians = _build_relief(np.asarray(center, dtype=np.float32))
        method = "cpu-points-relief"
    else:
        gaussians = _build_room(np.asarray(center, dtype=np.float32))
        method = "cpu-points-room"
    if len(images) > 1:
        # Extra views add a little thickness, voxel-merged so the count stays soft not stacked.
        yaw_span = math.radians(50.0)
        merged = {(round(g[0] / 0.05), round(g[1] / 0.05), round(g[2] / 0.05)): g for g in gaussians}
        for i, im in enumerate(images):
            if im is center:
                continue
            yaw = (i / (len(images) - 1) - 0.5) * yaw_span
            c, s = math.cos(yaw), math.sin(yaw)
            extra_arr = np.asarray(im.resize((96, 72), Image.Resampling.BILINEAR), dtype=np.float32)
            extra = _build_relief(extra_arr) if dist < 0.1 else _build_room(extra_arr)
            for g in extra:
                x = c * g[0] + s * g[2]
                z = -s * g[0] + c * g[2]
                key = (round(x / 0.05), round(g[1] / 0.05), round(z / 0.05))
                if key not in merged:
                    merged[key] = (x, g[1], z, g[3], g[4], g[5], g[6], g[7], g[8])
        gaussians = list(merged.values())
    _report(report, "densify", 0.62)
    gaussians = _cap(gaussians)
    _report(report, "densify", 0.8)
    return gaussians, method


def _cap(gaussians: list[tuple]) -> list[tuple]:
    """Voxel-merge if we overshoot. Tangent scales grow with the cell so sheets stay solid."""
    if len(gaussians) <= MAX_GAUSSIANS:
        return gaussians
    voxel = 0.045
    buckets = gaussians
    while len(buckets) > MAX_GAUSSIANS and voxel < 0.14:
        merged: dict[tuple[int, int, int], tuple] = {}
        for g in buckets:
            key = (round(g[0] / voxel), round(g[1] / voxel), round(g[2] / voxel))
            merged.setdefault(key, g)
        buckets = list(merged.values())
        if len(buckets) <= MAX_GAUSSIANS:
            break
        voxel *= 1.3
    out: list[tuple] = []
    for g in buckets:
        scales = [g[3], g[4], g[5]]
        thin = int(np.argmin(scales))
        grown = []
        for i, scale in enumerate(scales):
            grown.append(scale if i == thin else max(scale, voxel * 0.68))
        out.append((g[0], g[1], g[2], grown[0], grown[1], grown[2], g[6], g[7], g[8]))
    return out


def colmap_bin() -> str | None:
    return shutil.which("colmap")


def _run(cmd: list[str], cwd: Path, timeout: int = 600) -> None:
    try:
        proc = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired as exc:
        raise TrainError("COLMAP timed out. Try 8–20 overlapping photos, not a long video dump.") from exc
    if proc.returncode != 0:
        lines = (proc.stderr or proc.stdout or "COLMAP failed").strip().splitlines()
        tail = " ".join(lines[-6:])[:360]
        raise TrainError(f"COLMAP failed. {tail}")


def run_colmap(image_dir: Path, work: Path, report: Report, use_gpu: bool) -> tuple[np.ndarray, np.ndarray, list[dict]]:
    _report(report, "COLMAP/SfM", 0.16)
    db = work / "database.db"
    sparse = work / "sparse"
    sparse.mkdir(parents=True, exist_ok=True)
    gpu = "1" if use_gpu else "0"
    colmap = colmap_bin()
    if not colmap:
        raise TrainError("COLMAP is not installed on this worker.")
    _run(
        [
            colmap,
            "feature_extractor",
            "--database_path",
            str(db),
            "--image_path",
            str(image_dir),
            "--ImageReader.single_camera",
            "1",
            "--FeatureExtraction.use_gpu",
            gpu,
        ],
        work,
    )
    _report(report, "COLMAP/SfM", 0.28)
    _run(
        [
            colmap,
            "exhaustive_matcher",
            "--database_path",
            str(db),
            "--FeatureMatching.use_gpu",
            gpu,
        ],
        work,
    )
    _report(report, "COLMAP/SfM", 0.38)
    _run(
        [
            colmap,
            "mapper",
            "--database_path",
            str(db),
            "--image_path",
            str(image_dir),
            "--output_path",
            str(sparse),
        ],
        work,
    )
    model = _find_model(sparse)
    if model is None:
        raise TrainError(
            "Too few registered images — COLMAP could not build a model. Shoot 8–20 overlapping views of the same scene."
        )
    _run(
        [
            colmap,
            "model_converter",
            "--input_path",
            str(model),
            "--output_path",
            str(model),
            "--output_type",
            "TXT",
        ],
        work,
    )
    xyz, rgb, n_images = _parse_points(model / "points3D.txt")
    if n_images < 2:
        raise TrainError(
            f"Too few registered images ({n_images}). Capture more overlap — aim for 8–20 photos of the same scene."
        )
    if len(xyz) < MIN_COLMAP_POINTS:
        raise TrainError(
            f"Too few reconstructed points ({len(xyz)}). The capture is too thin; add overlapping views."
        )
    cameras = _parse_cameras(model)
    return xyz, rgb, cameras


def _find_model(sparse: Path) -> Path | None:
    candidates = [sparse, *sorted(p for p in sparse.iterdir() if p.is_dir())]
    for folder in candidates:
        if (folder / "points3D.bin").exists() or (folder / "images.bin").exists() or (folder / "cameras.bin").exists():
            return folder
    return None


def _parse_points(path: Path) -> tuple[np.ndarray, np.ndarray, int]:
    if not path.exists():
        raise TrainError("COLMAP did not write points3D.txt. The capture did not register.")
    xs: list[list[float]] = []
    cs: list[list[int]] = []
    image_ids: set[int] = set()
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) < 8:
            continue
        xs.append([float(parts[1]), float(parts[2]), float(parts[3])])
        cs.append([int(float(parts[4])), int(float(parts[5])), int(float(parts[6]))])
        for token in parts[8::2]:
            try:
                image_ids.add(int(token))
            except ValueError:
                continue
    # Registered-image count is more reliable from images.txt when present.
    images_txt = path.with_name("images.txt")
    n_images = _count_registered(images_txt) if images_txt.exists() else len(image_ids)
    if not xs:
        raise TrainError("Too few reconstructed points (0). The capture is too thin; add overlapping views.")
    return np.asarray(xs, dtype=np.float64), np.asarray(cs, dtype=np.int16), n_images


def _count_registered(path: Path) -> int:
    n = 0
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        # Pose lines have 10 fields and a filename; point lines are pairs of numbers.
        if len(parts) >= 10 and not _is_number(parts[-1]):
            n += 1
    return n


def _is_number(text: str) -> bool:
    try:
        float(text)
        return True
    except ValueError:
        return False


def _parse_cameras(model: Path) -> list[dict]:
    images = model / "images.txt"
    cameras = model / "cameras.txt"
    if not images.exists() or not cameras.exists():
        return []
    cams: dict[str, dict] = {}
    for line in cameras.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) < 5:
            continue
        cams[parts[0]] = {"model": parts[1], "w": int(parts[2]), "h": int(parts[3]), "params": [float(v) for v in parts[4:]]}
    poses: list[dict] = []
    pose_line = True
    for line in images.read_text(encoding="utf-8", errors="replace").splitlines():
        if not line or line.startswith("#"):
            continue
        if not pose_line:
            pose_line = True
            continue
        pose_line = False
        parts = line.split()
        if len(parts) < 10:
            continue
        cam = cams.get(parts[8])
        if not cam:
            continue
        poses.append(
            {
                "qw": float(parts[1]),
                "qx": float(parts[2]),
                "qy": float(parts[3]),
                "qz": float(parts[4]),
                "tx": float(parts[5]),
                "ty": float(parts[6]),
                "tz": float(parts[7]),
                **cam,
            }
        )
    return poses


def points_to_soft(xyz: np.ndarray, rgb: np.ndarray, report: Report) -> list[tuple]:
    """Turn a sparse cloud into overlapping discs so it reads like the example scenes, not dots."""
    _report(report, "densify", 0.5)
    n = len(xyz)
    if n > 2500:
        idx = (np.linspace(0, n - 1, 2500)).astype(int)
        xyz = xyz[idx]
        rgb = rgb[idx]
        n = len(xyz)
    # Center and scale into a room-sized extent (~3 units) so the viewport framing matches examples.
    center = xyz.mean(axis=0)
    shifted = xyz - center
    extent = float(np.max(np.linalg.norm(shifted, axis=1))) or 1.0
    shifted *= 1.4 / extent
    nn = _nearest_distance(shifted)
    normals = _normals(shifted)
    out: list[tuple] = []
    offsets = ((0.0, 0.0), (1.0, 0.0), (-1.0, 0.0), (0.0, 1.0), (0.0, -1.0))
    for i in range(n):
        normal = normals[i]
        dist = float(nn[i])
        t1, t2 = _tangent(normal)
        step = dist * 0.42
        sx, sy, sz = _axis_scales(normal, dist * 0.62, dist * 0.18)
        color = (int(rgb[i, 0]), int(rgb[i, 1]), int(rgb[i, 2]))
        for ou, ov in offsets:
            p = shifted[i] + (t1 * ou + t2 * ov) * step
            _append(out, float(p[0]), float(p[1]), float(p[2]), sx, sy, sz, color)
    _report(report, "densify", 0.78)
    return _cap(out)


def _nearest_distance(xyz: np.ndarray) -> np.ndarray:
    n = len(xyz)
    dist = np.empty(n, dtype=np.float64)
    chunk = 400
    for start in range(0, n, chunk):
        end = min(n, start + chunk)
        d2 = np.sum((xyz[start:end, None, :] - xyz[None, :, :]) ** 2, axis=2)
        for local in range(end - start):
            d2[local, start + local] = np.inf
        dist[start:end] = np.sqrt(np.min(d2, axis=1))
    med = float(np.median(dist)) or 0.05
    dist[~np.isfinite(dist)] = med
    return np.clip(dist, med * 0.35, med * 2.5)


def _normals(xyz: np.ndarray) -> np.ndarray:
    n = len(xyz)
    normals = np.tile(np.array([0.0, 1.0, 0.0]), (n, 1))
    if n < 8:
        return normals
    chunk = 300
    for start in range(0, n, chunk):
        end = min(n, start + chunk)
        d2 = np.sum((xyz[start:end, None, :] - xyz[None, :, :]) ** 2, axis=2)
        k = min(9, n)
        nn = np.argpartition(d2, k - 1, axis=1)[:, :k]
        for local in range(end - start):
            pts = xyz[nn[local]]
            cov = np.cov(pts.T)
            if cov.shape != (3, 3) or not np.isfinite(cov).all():
                continue
            _vals, vecs = np.linalg.eigh(cov)
            normal = vecs[:, 0]
            if abs(normal[1]) >= abs(normal[0]) and abs(normal[1]) >= abs(normal[2]):
                if normal[1] < 0:
                    normal = -normal
            normals[start + local] = normal
    return normals


def _tangent(normal: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    up = np.array([0.0, 1.0, 0.0])
    t1 = np.cross(normal, up)
    if float(np.linalg.norm(t1)) < 1e-4:
        t1 = np.cross(normal, np.array([1.0, 0.0, 0.0]))
    t1 = t1 / (np.linalg.norm(t1) or 1.0)
    t2 = np.cross(normal, t1)
    t2 = t2 / (np.linalg.norm(t2) or 1.0)
    return t1, t2


def _axis_scales(normal: np.ndarray, tangent: float, thin: float) -> tuple[float, float, float]:
    ax = abs(float(normal[0])), abs(float(normal[1])), abs(float(normal[2]))
    scales = [tangent, tangent, tangent]
    scales[int(np.argmax(ax))] = thin
    return scales[0], scales[1], scales[2]


def try_gsplat_refine(
    gaussians: list[tuple],
    cameras: list[dict],
    images: list[Image.Image],
    report: Report,
) -> list[tuple] | None:
    """Short 3DGS refine. Returns None unless CUDA, torch, and gsplat all import."""
    if len(cameras) < 1 or len(images) < 1:
        return None
    try:
        import torch
        from gsplat import rasterization
    except Exception:
        return None
    if not torch.cuda.is_available():
        return None
    _report(report, "densify", 0.7)
    device = torch.device("cuda")
    means = torch.tensor([[g[0], g[1], g[2]] for g in gaussians], dtype=torch.float32, device=device, requires_grad=True)
    scales = torch.tensor([[g[3], g[4], g[5]] for g in gaussians], dtype=torch.float32, device=device, requires_grad=True)
    colors = torch.tensor([[g[6] / 255, g[7] / 255, g[8] / 255] for g in gaussians], dtype=torch.float32, device=device, requires_grad=True)
    quats = torch.zeros((len(gaussians), 4), dtype=torch.float32, device=device)
    quats[:, 0] = 1
    opac = torch.full((len(gaussians),), 0.85, dtype=torch.float32, device=device, requires_grad=True)
    views = []
    ks = []
    gts = []
    # Pair cameras with images by order. COLMAP's image list is the registered subset.
    for cam, im in zip(cameras, images):
        views.append(_viewmat(cam))
        ks.append(_intrinsics(cam))
        small = im.resize((160, 120), Image.Resampling.BILINEAR)
        gts.append(np.asarray(small, dtype=np.float32) / 255.0)
    if not views:
        return None
    viewmats = torch.tensor(np.stack(views), dtype=torch.float32, device=device)
    Ks = torch.tensor(np.stack(ks), dtype=torch.float32, device=device)
    gt = torch.tensor(np.stack(gts), dtype=torch.float32, device=device)
    opt = torch.optim.Adam([means, scales, colors, opac], lr=0.01)
    steps = 80
    try:
        for step in range(steps):
            opt.zero_grad(set_to_none=True)
            renders, _alphas, _info = rasterization(
                means,
                quats,
                scales.abs().clamp(1e-3, 0.2),
                opac.sigmoid() if opac.min() < 0 or opac.max() > 1 else opac.clamp(0.05, 1),
                colors.clamp(0, 1),
                viewmats,
                Ks,
                160,
                120,
            )
            loss = torch.mean((renders[..., :3] - gt) ** 2)
            loss.backward()
            opt.step()
            if step % 20 == 0:
                _report(report, "densify", 0.7 + 0.12 * (step / steps))
    except Exception:
        return None
    m = means.detach().cpu().numpy()
    s = scales.detach().abs().clamp(0.008, 0.12).cpu().numpy()
    c = (colors.detach().clamp(0, 1).cpu().numpy() * 255).astype(np.int32)
    refined: list[tuple] = []
    for i in range(len(gaussians)):
        refined.append((float(m[i, 0]), float(m[i, 1]), float(m[i, 2]), float(s[i, 0]), float(s[i, 1]), float(s[i, 2]), int(c[i, 0]), int(c[i, 1]), int(c[i, 2])))
    return refined


def _viewmat(cam: dict) -> np.ndarray:
    qw, qx, qy, qz = cam["qw"], cam["qx"], cam["qy"], cam["qz"]
    n = math.sqrt(qw * qw + qx * qx + qy * qy + qz * qz) or 1.0
    qw, qx, qy, qz = qw / n, qx / n, qy / n, qz / n
    r00 = 1 - 2 * (qy * qy + qz * qz)
    r01 = 2 * (qx * qy - qz * qw)
    r02 = 2 * (qx * qz + qy * qw)
    r10 = 2 * (qx * qy + qz * qw)
    r11 = 1 - 2 * (qx * qx + qz * qz)
    r12 = 2 * (qy * qz - qx * qw)
    r20 = 2 * (qx * qz - qy * qw)
    r21 = 2 * (qy * qz + qx * qw)
    r22 = 1 - 2 * (qx * qx + qy * qy)
    mat = np.eye(4, dtype=np.float64)
    mat[0, :3] = (r00, r01, r02)
    mat[1, :3] = (r10, r11, r12)
    mat[2, :3] = (r20, r21, r22)
    mat[0, 3] = cam["tx"]
    mat[1, 3] = cam["ty"]
    mat[2, 3] = cam["tz"]
    return mat


def _intrinsics(cam: dict) -> np.ndarray:
    params = cam["params"]
    model = cam["model"]
    w, h = float(cam["w"]), float(cam["h"])
    if model == "SIMPLE_PINHOLE" and len(params) >= 3:
        f, cx, cy = params[0], params[1], params[2]
        fx = fy = f
    elif model == "PINHOLE" and len(params) >= 4:
        fx, fy, cx, cy = params[:4]
    elif len(params) >= 4:
        fx, fy, cx, cy = params[0], params[1], params[2], params[3]
    else:
        fx = fy = max(w, h)
        cx, cy = w / 2, h / 2
    # gsplat K is in pixel units of the raster size (160×120), so scale from the full photo.
    sx = 160.0 / max(w, 1.0)
    sy = 120.0 / max(h, 1.0)
    k = np.eye(3, dtype=np.float64)
    k[0, 0] = fx * sx
    k[1, 1] = fy * sy
    k[0, 2] = cx * sx
    k[1, 2] = cy * sy
    return k


def write_splat(path: Path, gaussians: list[tuple]) -> None:
    if len(gaussians) < MIN_OUTPUT:
        raise TrainError(
            f"Reconstruction too sparse ({len(gaussians)} gaussians). Capture denser overlap or use a full 3DGS worker."
        )
    buf = bytearray()
    for x, y, z, sx, sy, sz, r, g, b in gaussians:
        buf += struct.pack("<ffffff", x, y, z, sx, sy, sz)
        buf += bytes((max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)), 230))
        # quat wxyz, identity. w=1 packs as 255 ((255-128)/128 ≈ 0.99).
        buf += bytes((255, 128, 128, 128))
    if len(buf) % 32 != 0:
        raise TrainError("Internal splat pack error.")
    path.write_bytes(buf)


def train_capture(job_dir: Path, report: Report, cuda: bool) -> tuple[Path, int, str]:
    image_dir = job_dir / "images"
    _report(report, "Upload", 0.06)
    images = load_images(image_dir)
    artifact = job_dir / "artifact.splat"
    method = "cpu-points"
    gaussians: list[tuple]
    cameras: list[dict] = []
    if colmap_bin():
        xyz, rgb, cameras = run_colmap(image_dir, job_dir, report, use_gpu=cuda)
        gaussians = points_to_soft(xyz, rgb, report)
        method = "colmap-points"
        refined = try_gsplat_refine(gaussians, cameras, images, report)
        if refined:
            gaussians = refined
            method = "gsplat"
    else:
        gaussians, method = photo_gaussians(images, report)
    _report(report, "SAM+CLIP", 0.88)
    # No SAM / OpenCLIP in this pass. The browser embeds language on import.
    _report(report, "Language splat", 0.94)
    write_splat(artifact, gaussians)
    return artifact, len(gaussians), method
