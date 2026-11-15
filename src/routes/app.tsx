import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { App } from "@/components/App";
import { preloadLivingRoom } from "@/splat/livingRoom";
import { exampleFromAppUrl, resolveExampleId } from "@/splat/scene";
import { preloadSemantic } from "@/splat/semanticScenes";
import { useStudio } from "@/splat/store";

type AppSearch = {
  scene?: string;
  example?: string;
  q?: string;
  intent?: string;
};

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): AppSearch => ({
    scene: typeof search.scene === "string" ? search.scene : undefined,
    example: typeof search.example === "string" ? search.example : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
    intent: typeof search.intent === "string" ? search.intent : undefined,
  }),
  head: () => ({
    meta: [
      { title: "SplatSearch — search inside 3D scenes with plain language" },
      {
        name: "description",
        content:
          "Search objects inside real 3D Gaussian splat scenes with plain language. Type a name, fly to it, and hover to see labels. Add your own scene from a phone video.",
      },
    ],
  }),
  component: StudioRoute,
});

function preloadExample(id: string) {
  if (id === "living-room-semantic") preloadLivingRoom(false);
  else preloadSemantic(id);
}

const bootExample = exampleFromAppUrl();
if (bootExample) preloadExample(bootExample);

let kickedId: string | null = null;
let appliedQuery = "";

function StudioRoute() {
  const { scene, example, q } = Route.useSearch();
  const id = resolveExampleId(example) ?? resolveExampleId(scene) ?? "living-room-semantic";
  if (typeof window !== "undefined") {
    preloadExample(id);
    const key = `${id}|${q ?? ""}`;
    if (appliedQuery !== key) {
      appliedQuery = key;
      const text = (q ?? "").trim();
      if (text) useStudio.setState({ query: text, pendingQuery: text });
    }
    if (kickedId !== id) {
      kickedId = id;
      queueMicrotask(() => useStudio.getState().loadExample(id));
    }
  }
  useEffect(() => {
    useStudio.getState().loadExample(id);
  }, [id]);
  return <App autoExample={id} />;
}