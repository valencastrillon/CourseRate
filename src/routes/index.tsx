import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { HomePage } from "@/components/home-page";

const courseSearchSchema = z.object({
  q: z.string().optional(),
  categoria: z.string().optional(),
  estrellas: z.coerce.number().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: courseSearchSchema,
  head: () => ({
    meta: [
      { title: "CourseRate — Reseñas de cursos de tecnología" },
      {
        name: "description",
        content:
          "Descubre reseñas honestas de cursos de programación, datos, IA, cloud y diseño antes de inscribirte.",
      },
      { property: "og:title", content: "CourseRate — Reseñas de cursos de tecnología" },
      {
        property: "og:description",
        content: "Compara contenido, actualización y precio con opiniones reales de la comunidad.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  return (
    <HomePage
      query={search.q ?? ""}
      category={search.categoria ?? "Todas"}
      minRating={search.estrellas ?? 0}
    />
  );
}
