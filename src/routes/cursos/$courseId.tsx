import { createFileRoute } from "@tanstack/react-router";

import { CourseDetail } from "@/components/course-detail";

export const Route = createFileRoute("/cursos/$courseId")({
  head: () => ({
    meta: [
      { title: "Detalle del curso — CourseRate" },
      {
        name: "description",
        content:
          "Consulta la puntuación, las métricas y las opiniones de alumnos sobre este curso en CourseRate.",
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
