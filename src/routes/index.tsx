import { createFileRoute } from "@tanstack/react-router";

import { HomePage } from "@/components/home-page";
import { catalogOptions } from "@/lib/catalog-queries";
import { parseCourseSearch } from "@/lib/course-search";

export const Route = createFileRoute("/")({
  validateSearch: parseCourseSearch,
  loader: ({ context }) =>
    context.queryClient.ensureInfiniteQueryData(catalogOptions()).then(() => undefined),
  head: () => ({
    meta: [
      { title: "CourseRate — Reseñas de cursos de tecnología" },
      {
        name: "description",
        content:
          "Explora mi diario de cursos de tecnología, mis calificaciones personales y los comentarios de visitantes.",
      },
      { property: "og:title", content: "CourseRate — Reseñas de cursos de tecnología" },
      {
        property: "og:description",
        content:
          "Calificaciones personales de la administradora y comentarios de visitantes con nombre o anónimos.",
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
