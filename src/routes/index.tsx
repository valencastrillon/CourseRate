import { createFileRoute } from "@tanstack/react-router";

import { PitchSprint } from "@/components/pitch-sprint";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pitch Sprint — Game Jam Pitch Timer" },
      {
        name: "description",
        content:
          "A clean game-jam pitch timer with creative prompt cards, custom rounds, and halfway, ten-second, and time-up alerts.",
      },
      { property: "og:title", content: "Pitch Sprint — Game Jam Pitch Timer" },
      {
        property: "og:description",
        content: "One prompt. One timer. Run a sharper game-jam pitch round with Pitch Sprint.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <PitchSprint />;
}
