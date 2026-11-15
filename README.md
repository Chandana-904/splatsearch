# SplatSearch

SplatSearch lets you search inside semantic 3D Gaussian splat scenes with plain language. Every Gaussian carries an object label (from Grounding-DINO + SAM masks, lifted onto the splats), so typing a name such as "bottle" or "sofa" finds the matching splats in the scene.

**Live demo:** [https://splatsearch.grok.me](https://splatsearch.grok.me)

## Features

- **Search by name.** Type an object name and the camera flies to it. Matches keep their real colours; the rest of the scene dims. Labels have synonyms and phrase groups, so queries like "something to sit on" also work.
- **Hover labels.** Move over the scene and a label appears on the object under the cursor.
- **Six example scenes.** Living Room, Lego Bulldozer Table, Kitchen Counter, Bonsai Studio, My Desk, and My Table. In the app catalog the first four are titled with “(semantic)”. Each ships a quick first-paint version and a full-detail (HQ) version.
- **Shareable links.** Open a scene and a query with `/app?example=<slug>&q=<query>`, for example [`/app?example=table&q=earphones`](https://splatsearch.grok.me/app?example=table&q=earphones). Slugs are `living-room`, `lego-kitchen`, `kitchen-counter`, `bonsai-room`, `desk`, and `table`. The **Copy link** button in the app copies one.
- **Display modes.** RGB, Depth, Opacity, Heat, Segments, and Split.
- **Light and dark theme.** A toggle on the landing page and in the app, remembered in the browser.
- **Add your own scene.** In the app menu, **Add my scene** takes a walkaround video, photos, or a zip of photos and sends it to a Google Colab GPU worker. You can name the objects to label and pick Standard (the default) or High quality. Get the notebook from **Add my scene** (it downloads [`public/SplatSearch_GPU_Worker.ipynb`](public/SplatSearch_GPU_Worker.ipynb)). Added scenes are kept in your browser, and the notebook can also save each finished scene to Google Drive (`MyDrive/SplatSearch scenes`).
- **Open files.** The studio can also open a 3D Gaussian PLY or an antimatter15 `.splat` file.

The landing page (`/`) has a live 3D hero plus Features, Demo, Pipeline, Before / After, Results, Example scenes, and FAQ sections.

## How it works

A new capture is processed by the Colab GPU worker in this order:

1. Frames are taken from the walkaround video or photo set.
2. Cameras are solved with COLMAP (pycolmap), giving a pose for each frame.
3. The scene is trained as 3D Gaussian Splatting with gsplat (MCMC).
4. Objects are labelled: Grounding-DINO-tiny boxes and SAM ViT-B masks on posed views, then a visibility-aware vote (with kNN smoothing) onto each splat.
5. The worker packs a `.splat` file, a matching `labels.bin` (one label id per Gaussian) and `labels.json`, plus a smaller quick-paint copy. The browser loads and searches them.

My Desk and My Table were made this way. The four Mip-NeRF 360 example scenes use pretrained INRIA 3DGS models with labels added by the same Grounding-DINO + SAM step. All six live under `public/examples/`.

## Run locally

Node.js and npm are required.

```bash
npm install
npm run dev
```

The dev server listens on port 8080 ([http://127.0.0.1:8080](http://127.0.0.1:8080)).

Other scripts from `package.json`:

```bash
npm run build        # production build (also runs database migrations)
npm run preview      # preview the production build (port 8081)
npm run typecheck
npm run test
npm run lint
```

To add your own scene, open the Colab notebook, choose a T4 GPU runtime, run all cells, and paste the Worker URL into **Add my scene**, then press **Test connection**.

`server/cuda-worker/` holds an older self-hosted Python worker (port 8091). It trains photos into a splat (COLMAP, optional gsplat refine) but does not label objects; see [server/cuda-worker/README.md](server/cuda-worker/README.md).

## Project structure

```
src/components/     # Landing page, 3D hero, studio app, viewport, add-scene sheet, theme toggle
src/splat/          # Rasterizer, search, hover picking, example scenes, file import, worker client
src/routes/         # `/` (landing) and `/app` (studio)
public/             # Example `.splat` / label files, Colab notebook, landing assets
server/cuda-worker/ # Optional self-hosted photo-training worker
```

## About

This is a college major project.
