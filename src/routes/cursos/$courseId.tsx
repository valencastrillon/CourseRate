import { createFileRoute } from "@tanstack/react-router";

import { courseOptions, commentsOptions } from "@/lib/catalog-queries";
import { CourseDetail } from "@/components/course-detail";

export const Route = createFileRoute("/cursos/$courseId")({
  loader: async ({ params, context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(courseOptions(params.courseId)),
      context.queryClient.ensureInfiniteQueryData(commentsOptions(params.courseId)),
    ]);
  },
  errorComponent: () => <p>No se pudo cargar el curso.</p>,
  notFoundComponent: () => <p>Curso no encontrado.</p>,
  head: () => ({
    meta: [
      { title: "Detalle del curso — CourseRate" },
      {
        name: "description",
        content:
          "Consulta la calificación personal de la administradora y los comentarios de visitantes sobre este curso en CourseRate.",
      },
      { property: "og:title", content: "Opiniones del curso — CourseRate" },
      {
        property: "og:description",
        content: "Pros, contras y valoraciones reales para ayudarte a elegir tu próximo curso.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CourseRoute,
});

function CourseRoute() {
  const { courseId } = Route.useParams();
  return <CourseDetail courseId={courseId} />;
}
