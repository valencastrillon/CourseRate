import { ArrowUpRight, Clock3 } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { StarRating } from "@/components/star-rating";
import type { Course, CourseAccent } from "@/lib/courses";
import { useLanguage } from "@/lib/language-context";
import {
  getCourseDuration,
  getCourseInstructor,
  getCourseTitle,
  getCourseVerdict,
} from "@/lib/translations";
import { cn } from "@/lib/utils";

export const courseAccentClasses: Record<CourseAccent, string> = {
  violet: "bg-primary/15 text-primary",
  blue: "bg-info/15 text-info",
  cyan: "bg-success/15 text-success",
  amber: "bg-warning/15 text-warning",
};

export function CourseCard({ course }: { course: Course }) {
  const { copy, language } = useLanguage();
  const title = getCourseTitle(course, language);
  const tags = [
    copy.levels[course.level],
    copy.prices[course.price],
    ...(course.practical ? [copy.common.practical] : []),
  ];

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-border bg-card p-5 shadow-card transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-4">
        <div
          className={cn(
            "grid size-11 shrink-0 place-items-center rounded-xl font-display text-sm font-bold",
            courseAccentClasses[course.accent],
          )}
          aria-hidden="true"
        >
          {course.monogram}
        </div>
        <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
          {copy.categories[course.category]}
        </span>
      </div>

      <div className="mt-5 min-w-0">
        <p className="text-xs font-medium text-muted-foreground">{course.platform}</p>
        <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug tracking-tight text-foreground">
          <Link
            to="/cursos/$courseId"
            params={{ courseId: course.id }}
            className="transition-colors group-hover:text-primary focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          >
            {title}
          </Link>
        </h3>
        <p className="mt-1 truncate text-xs text-muted-foreground">
          {copy.course.by} {getCourseInstructor(course, language)}
        </p>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs text-muted-foreground">
          {course.isExample ? copy.personal.example : copy.personal.myRating}
        </p>
        {course.rating > 0 ? (
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm font-semibold">{course.rating.toFixed(1)}</span>
            <StarRating value={course.rating} size="sm" />
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{copy.personal.unrated}</p>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="rounded-md bg-muted px-2 py-1 text-[11px] text-muted-foreground"
          >
            {tag}
          </span>
        ))}
      </div>

      <p className="mt-4 line-clamp-2 text-sm leading-6 text-muted-foreground">
        “{getCourseVerdict(course, language)}”
      </p>

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock3 className="size-3.5" aria-hidden="true" />
          {getCourseDuration(course, language)}
        </span>
        <Link
          to="/cursos/$courseId"
          params={{ courseId: course.id }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:text-primary-hover"
          aria-label={copy.course.viewDetail.replace("{title}", title)}
        >
          {copy.course.viewCourse}
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
