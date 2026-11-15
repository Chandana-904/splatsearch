import { Link } from "@tanstack/react-router";
import { ArrowUp, ChevronsLeftRight, Images, MousePointer2, Search, Tags, Video } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { HeroTable } from "@/components/HeroTable";
import { ThemeToggle } from "@/components/ThemeToggle";
import { EXAMPLES, exampleSlug, type ExampleMeta } from "@/splat/scene";

const PIPELINE = [
  ["Walkaround video", "or a set of photos"],
  ["Frame extraction", "still frames from the clip"],
  ["COLMAP poses", "a camera for every frame"],
  ["3D Gaussian Splatting", "gsplat on a Colab T4"],
  ["Object masks", "Grounding-DINO + SAM"],
  ["Per-splat labels", "visibility vote"],
  ["Search in the browser", "type a name, fly to it"],
] as const;

const RESULTS: { name: string; kind: string; fields: { label: string; value: string }[] }[] = [
  {
    name: "My Table",
    kind: "Your phone capture",
    fields: [
      { label: "Source", value: "Phone video, 150 of 150 frames placed by COLMAP" },
      { label: "Training", value: "gsplat MCMC, 12,000 steps, Standard quality, Colab T4" },
      { label: "Train time", value: "26 min 12 s (1,572 s)" },
      { label: "PSNR", value: "29.69" },
      { label: "Gaussians", value: "366,117 (HQ); 250,000 in the quick first paint" },
      { label: "Label views", value: "60" },
      { label: "Searchable objects", value: "table, bottle, remote control, earphones, notebook, keys" },
      { label: "Note", value: "Object names were typed for this job. The watch was not labelled (0 splats)." },
    ],
  },
  {
    name: "My Desk",
    kind: "Your phone capture",
    fields: [
      { label: "Source", value: "Phone video, 118 of 150 frames placed by COLMAP" },
      { label: "Training", value: "gsplat MCMC, 12,000 steps, Standard quality, Colab T4" },
      { label: "Train time", value: "16 min 39 s (999 s)" },
      { label: "PSNR", value: "31.82" },
      { label: "Gaussians", value: "353,436 (HQ); 250,000 in the quick first paint" },
      { label: "Label views", value: "60" },
      { label: "Searchable objects", value: "laptop, keyboard, notebook, desk, electronics" },
      { label: "Note", value: "This job used automatic vocabulary (object names were not applied). 12 object classes received splat labels; the chips above are the ones used in the app." },
    ],
  },
  {
    name: "Living Room",
    kind: "Example scene (pretrained)",
    fields: [
      { label: "Source", value: "Mip-NeRF 360 “room” (INRIA 3DGS, iteration 30,000)" },
      { label: "Source images", value: "311 (from the pretrained model’s cameras.json)" },
      { label: "Training", value: "Pretrained INRIA 3DGS, iteration 30,000; labels added with Grounding-DINO + SAM" },
      { label: "Gaussians", value: "780,000 (HQ); 150,000 in the quick first paint" },
      { label: "Label views", value: "52" },
      { label: "Object labels", value: "20 classes with splats" },
      { label: "Example searches", value: "sofa, piano, teddy bear, bowl, television / speaker" },
    ],
  },
  {
    name: "Lego Bulldozer Table",
    kind: "Example scene (pretrained)",
    fields: [
      { label: "Source", value: "Mip-NeRF 360 “kitchen” (INRIA 3DGS, iteration 30,000)" },
      { label: "Source images", value: "279 (from the pretrained model’s cameras.json)" },
      { label: "Training", value: "Pretrained INRIA 3DGS, iteration 30,000; labels added with Grounding-DINO + SAM" },
      { label: "Gaussians", value: "780,000 (HQ); 250,000 in the quick first paint" },
      { label: "Label views", value: "70" },
      { label: "Object labels", value: "11 classes with splats" },
      { label: "Example searches", value: "lego bulldozer, oven gloves, placemat, chair, potted plant" },
    ],
  },
  {
    name: "Kitchen Counter",
    kind: "Example scene (pretrained)",
    fields: [
      { label: "Source", value: "Mip-NeRF 360 “counter” (INRIA 3DGS, iteration 30,000)" },
      { label: "Source images", value: "240 (from the pretrained model’s cameras.json)" },
      { label: "Training", value: "Pretrained INRIA 3DGS, iteration 30,000; labels added with Grounding-DINO + SAM" },
      { label: "Gaussians", value: "780,000 (HQ); 250,000 in the quick first paint" },
      { label: "Label views", value: "60" },
      { label: "Object labels", value: "19 classes with splats" },
      { label: "Example searches", value: "egg carton, oven gloves, bread, steel bowl, potted plant" },
    ],
  },
  {
    name: "Bonsai Studio",
    kind: "Example scene (pretrained)",
    fields: [
      { label: "Source", value: "Mip-NeRF 360 “bonsai” (INRIA 3DGS, iteration 30,000)" },
      { label: "Source images", value: "292 (from the pretrained model’s cameras.json)" },
      { label: "Training", value: "Pretrained INRIA 3DGS, iteration 30,000; labels added with Grounding-DINO + SAM" },
      { label: "Gaussians", value: "780,000 (HQ); 250,000 in the quick first paint" },
      { label: "Label views", value: "73" },
      { label: "Object labels", value: "16 classes with splats" },
      { label: "Example searches", value: "bonsai tree, piano keyboard, bicycle, office chair, plush toy" },
    ],
  },
];

const FAQS: { q: string; a: string }[] = [
  {
    q: "Which files can I open?",
    a: "A 1–2 minute walkaround video or photos, trained on a free Colab GPU. The studio can also open a 3D Gaussian PLY or an antimatter .splat.",
  },
  {
    q: "Do I need my own GPU?",
    a: "No. The six example scenes search in the browser. A new scene trains on a free Colab GPU at Standard or High quality.",
  },
  {
    q: "Where do my photos go?",
    a: "They stay in this browser until you start Add my scene. The Colab worker URL you paste is the only place they are uploaded.",
  },
  {
    q: "Can I train a scene myself?",
    a: "Yes. Open the Colab notebook from Add my scene, run it, and paste the Worker URL. If that session is offline, the app says so.",
  },
  {
    q: "What does search actually match?",
    a: "The object label on each Gaussian. Hits stay in their real colours, everything else dims, and the camera flies to the match.",
  },
];

const HQ_COUNT: Record<string, number> = {
  "living-room-semantic": 780000,
  "lego-kitchen-semantic": 780000,
  "kitchen-counter-semantic": 780000,
  "bonsai-room-semantic": 780000,
  "desk-semantic": 353436,
  "table-semantic": 366117,
};

function useDarkClass() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const read = () => setDark(root.classList.contains("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

function Brand() {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-lime text-sm text-lime-ink">S</span>
      SplatSearch
    </span>
  );
}

function Feature({ icon, title, body }: { icon: ReactNode; title: string; body: string }) {
  return (
    <article className="flex gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-lime">{icon}</div>
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-muted">{body}</p>
      </div>
    </article>
  );
}

function sceneName(ex: ExampleMeta) {
  return ex.name.replace(" (semantic)", "");
}

function DemoClip() {
  const ref = useRef<HTMLVideoElement>(null);
  const [gif, setGif] = useState(false);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      video.preload = "auto";
      void video.play().catch(() => setGif(true));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) start();
      },
      { rootMargin: "240px" },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);
  if (gif) {
    return (
      <img
        src="/landing/demo.gif"
        alt="Search in action on My Table: bottle, then earphones"
        className="aspect-video w-full object-cover"
        loading="lazy"
      />
    );
  }
  return (
    <video
      ref={ref}
      className="aspect-video w-full bg-black object-cover"
      src="/landing/demo.mp4"
      poster="/examples/table/thumb.jpg"
      muted
      loop
      playsInline
      preload="none"
      onError={() => setGif(true)}
    />
  );
}

function Compare() {
  const [pos, setPos] = useState(50);
  return (
    <div
      className="relative aspect-video w-full touch-none overflow-hidden rounded-2xl bg-black select-none"
      onPointerDown={(event) => {
        const el = event.currentTarget;
        el.setPointerCapture(event.pointerId);
        const box = el.getBoundingClientRect();
        setPos(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
        const box = event.currentTarget.getBoundingClientRect();
        setPos(Math.min(100, Math.max(0, ((event.clientX - box.left) / box.width) * 100)));
      }}
    >
      <img src="/landing/after.jpg" alt="" draggable={false} loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      <img
        src="/landing/before.jpg"
        alt=""
        draggable={false}
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover"
        style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
      />
      <div className="pointer-events-none absolute inset-y-0 z-10 w-px bg-white shadow" style={{ left: `${pos}%` }}>
        <div className="absolute top-1/2 -ml-4 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-white/80 bg-white text-fg shadow">
          <ChevronsLeftRight className="size-4" />
        </div>
      </div>
      <span className="pointer-events-none absolute top-3 left-3 z-10 rounded-full bg-black/60 px-3 py-1 text-xs text-white">Phone video</span>
      <span className="pointer-events-none absolute top-3 right-3 z-10 rounded-full bg-black/60 px-3 py-1 text-xs text-white">
        3D Gaussian splat
      </span>
      <input
        type="range"
        min={0}
        max={100}
        value={pos}
        aria-label="Compare phone video and 3D Gaussian splat"
        onChange={(event) => setPos(Number(event.target.value))}
        className="absolute inset-0 z-20 h-full w-full cursor-ew-resize opacity-0"
      />
    </div>
  );
}

export function Landing() {
  const dark = useDarkClass();
  const scroller = useRef<HTMLDivElement>(null);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => setShowTop(el.scrollTop > 480);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div ref={scroller} data-scroller className="h-full overflow-x-hidden overflow-y-auto bg-bg text-fg">
      <header className="sticky top-0 z-40 px-3 pt-3">
        <div className="mx-auto flex max-w-6xl items-center gap-2 rounded-full border border-border bg-surface/85 px-2 py-1.5 shadow-sm backdrop-blur-md">
          <Link to="/" className="pl-1.5">
            <Brand />
          </Link>
          <nav className="ml-3 hidden items-center gap-5 text-sm text-muted md:flex">
            <a href="#scenes" className="hover:text-fg">
              Explore scenes
            </a>
            <a href="#features" className="hover:text-fg">
              Features
            </a>
            <a href="#how" className="hover:text-fg">
              How it works
            </a>
            <a href="#faq" className="hover:text-fg">
              FAQ
            </a>
          </nav>
          <div className="ml-auto flex items-center">
            <ThemeToggle />
            <Link to="/app" className="mr-1 rounded-full bg-lime px-4 py-2 text-sm font-medium text-lime-ink">
              Open App
            </Link>
          </div>
        </div>
      </header>

      <section className="relative mx-3 mt-4 h-[70vh] min-h-80 overflow-hidden rounded-3xl bg-[#050608] max-[430px]:mx-2 max-[430px]:h-[56vh] max-[430px]:min-h-0">
        <HeroTable />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-6 pt-28 pb-8 sm:px-10">
          <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-sky sm:text-5xl">
            Search inside 3D scenes with plain language
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/85 sm:text-base">
            Type a phrase. Matching Gaussians keep their colour with a lime rim, the rest dims, and the camera frames the hit.
          </p>
          <p className="mt-1 text-sm text-white/70">Type a name. The camera flies to it.</p>
          <div className="pointer-events-auto mt-5 flex flex-wrap gap-3">
            <Link to="/app" className="rounded-full bg-lime px-5 py-2.5 text-sm font-medium text-lime-ink">
              Try Now
            </Link>
            <Link to="/app" className="rounded-full border border-white/35 px-5 py-2.5 text-sm font-medium text-white">
              Add a scene
            </Link>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">FEATURES</p>
        <h2 className="mt-3 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">Search a real scene, not a heatmap.</h2>
        <p className="mt-3 max-w-2xl text-muted">
          Type an object's name. Matching Gaussians stay in their real colours, the rest dims, and the camera flies to the hit.
        </p>
        <div className="mt-10 grid items-start gap-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <Feature
              icon={<Search className="size-5" />}
              title="Search objects by name"
              body='Type "bottle" or "oven gloves". The camera flies to the match, those splats stay in their real colours, and the rest dims.'
            />
            <Feature
              icon={<MousePointer2 className="size-5" />}
              title="Hover to see names"
              body="Move over the scene and a label appears on the object under the cursor, including thin ones like a bottle, keys, or a remote."
            />
            <Feature
              icon={<Video className="size-5" />}
              title="Add your own scene"
              body="A 1–2 minute video or a set of photos, trained on a free Colab GPU at Standard or High quality. You name the objects."
            />
            <Feature
              icon={<Tags className="size-5" />}
              title="Every splat knows what it is"
              body="Labels sit on the Gaussians themselves, not a bounding box around the object."
            />
            <Feature
              icon={<Images className="size-5" />}
              title="Six real scenes"
              body="Living Room, Lego Bulldozer Table, Kitchen Counter, and Bonsai Studio, plus phone captures My Desk and My Table."
            />
          </div>
          <aside className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm lg:sticky lg:top-24">
            <div className="p-6 pb-4">
              <p className="text-xs font-semibold tracking-[0.18em] text-lime">PREVIEW</p>
              <h3 className="mt-3 text-2xl font-semibold">Search a real scene</h3>
              <p className="mt-2 text-sm text-muted">Type an object's name. The camera flies to it and everything else fades.</p>
            </div>
            <Link to="/app" search={{ example: "table" }} className="relative mx-6 block h-80 overflow-hidden rounded-xl">
              <img
                src="/landing/features-bottle.jpg"
                alt="My Table with the bottle kept in colour and the rest of the scene dimmed"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </Link>
            <div className="flex flex-wrap gap-2 px-6 py-5">
              {["Real captures", "Object search", "Colab training"].map((chip) => (
                <span key={chip} className="rounded-full border border-border bg-surface-2 px-3 py-1 text-xs text-muted">
                  {chip}
                </span>
              ))}
            </div>
          </aside>
        </div>
      </section>

      <section id="demo" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">DEMO</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Search in action</h2>
        <p className="mt-3 max-w-2xl text-muted">A short orbit of My Table, then a search for bottle and earphones.</p>
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-black">
          <DemoClip />
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">PIPELINE</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">How it works</h2>
        <p className="mt-3 max-w-2xl text-muted">From a phone video to a searchable 3D scene, trained on a free Colab GPU.</p>
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
          <img
            src={dark ? "/landing/pipeline-dark.svg" : "/landing/pipeline.svg"}
            alt="How SplatSearch works, from a walkaround video to search in the browser"
            loading="lazy"
            className="h-auto w-full"
          />
        </div>
        <ol className="sr-only">
          {PIPELINE.map(([title, detail], index) => (
            <li key={title}>
              {index + 1}. {title} — {detail}
            </li>
          ))}
        </ol>
      </section>

      <section id="compare" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">BEFORE / AFTER</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">From a phone video to a 3D scene</h2>
        <p className="mt-3 max-w-2xl text-muted">The same table, captured on a phone and reconstructed as 3D Gaussian splats.</p>
        <div className="mt-8">
          <Compare />
        </div>
      </section>

      <section id="results" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">RESULTS</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Results</h2>
        <p className="mt-3 max-w-2xl text-muted">
          Six real scenes. Two captured on a phone and trained on a free Colab T4; four from public Mip-NeRF 360 captures.
        </p>
        <div className="mt-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {RESULTS.map((card) => (
            <article key={card.name} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
              <p className="text-xs font-semibold tracking-[0.14em] text-lime uppercase">{card.kind}</p>
              <h3 className="mt-2 text-xl font-semibold">{card.name}</h3>
              <dl className="mt-4 space-y-3">
                {card.fields.map((field) => (
                  <div key={field.label}>
                    <dt className="text-xs font-medium tracking-wide text-muted uppercase">{field.label}</dt>
                    <dd className={`mt-0.5 text-sm leading-relaxed ${field.label === "Note" ? "text-muted" : ""}`}>{field.value}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section id="scenes" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">EXAMPLE SCENES</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">Six real captures.</h2>
        <p className="mt-3 max-w-2xl text-muted">
          Open any scene and search it by name. The first four are pretrained 3DGS examples. My Desk and My Table were captured on a phone.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EXAMPLES.map((ex) => (
            <article key={ex.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <img src={`/examples/${exampleSlug(ex.id)}/thumb.jpg`} alt="" loading="lazy" className="aspect-[16/10] w-full object-cover" />
              <div className="flex flex-1 flex-col p-4">
                <p className="text-xs font-medium text-lime">{ex.badge}</p>
                <h3 className="mt-1 font-semibold">{sceneName(ex)}</h3>
                <p className="mt-2 line-clamp-4 text-sm leading-relaxed text-muted">{ex.blurb}</p>
                <p className="mt-3 text-xs text-muted tabular">{(HQ_COUNT[ex.id] ?? ex.count ?? 0).toLocaleString("en-US")} Gaussians</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {ex.chips.slice(0, 4).map((chip) => (
                    <span key={chip} className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] text-muted">
                      {chip}
                    </span>
                  ))}
                </div>
                <Link
                  to="/app"
                  search={{ example: exampleSlug(ex.id) }}
                  className="mt-4 inline-flex h-10 items-center justify-center rounded-full bg-lime px-4 text-sm font-medium text-lime-ink"
                >
                  Open
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-5 py-8 pb-20">
        <p className="text-xs font-semibold tracking-[0.18em] text-lime">FAQ</p>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight">FAQ</h2>
        <div className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {FAQS.map((item) => (
            <details key={item.q} className="group px-5 py-4">
              <summary className="cursor-pointer list-none font-medium marker:content-none">
                <span className="flex items-center justify-between gap-4">
                  {item.q}
                  <span className="text-muted group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="border-t border-border">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
          <div>
            <Brand />
            <p className="mt-3 max-w-xs text-sm text-muted">Search inside a 3D Gaussian scene by the name of an object.</p>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-muted">ON THIS PAGE</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <a href="#features" className="hover:text-fg">
                  Features
                </a>
              </li>
              <li>
                <a href="#how" className="hover:text-fg">
                  How it works
                </a>
              </li>
              <li>
                <a href="#scenes" className="hover:text-fg">
                  Explore scenes
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-fg">
                  FAQ
                </a>
              </li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-muted">OPEN</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/app" className="hover:text-fg">
                  Open App
                </Link>
              </li>
              <li>
                <Link to="/app" className="hover:text-fg">
                  Add a scene
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </footer>

      {showTop && (
        <button
          type="button"
          aria-label="Back to top"
          className="fixed right-5 bottom-5 z-40 grid size-11 place-items-center rounded-full bg-lime text-lime-ink shadow-lg"
          onClick={() => scroller.current?.scrollTo({ top: 0, behavior: "smooth" })}
        >
          <ArrowUp className="size-5" />
        </button>
      )}
    </div>
  );
}
