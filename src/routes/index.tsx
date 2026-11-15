import { createFileRoute } from "@tanstack/react-router";
import { Landing } from "@/components/Landing";

export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "preload", as: "image", href: "/examples/table/thumb.jpg" }],
  }),
  component: Home,
});

function Home() {
  return <Landing />;
}
