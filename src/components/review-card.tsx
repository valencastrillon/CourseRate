import { Check, Minus, ThumbsUp } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { StarRating } from "@/components/star-rating";
import { getInitials, type Course, type Review } from "@/lib/courses";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import {
  formatReviewDate,
  getCourseTitle,
  getReviewAuthor,
  getReviewContent,
} from "@/lib/translations";
import { cn } from "@/lib/utils";

const statusClasses: Record<Review["status"], string> = {
  Completado: "bg-success/10 text-success",
  "En curso": "bg-info/10 text-info",
  Abandonado: "bg-muted text-muted-foreground",
};

export function ReviewCard({
  review,
  course,
  showCourse = false,
}: {
  review: Review;
  course: Course;
  showCourse?: boolean;
}) {
  const { helpfulReviewIds, toggleHelpful } = useCourseRate();
  const { copy, language } = useLanguage();
  const isHelpful = helpfulReviewIds.includes(review.id);
  const content = getReviewContent(review, language);

  return (
    <article className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
      {showCourse ? (
        <div className="mb-5 flex items-center justify-between gap-3 border-b border-border pb-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              {copy.review.reviewOf}
            </p>
            <Link
              to="/cursos/$courseId"
              params={{ courseId: course.id }}
              className="mt-1 block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
            >
              {getCourseTitle(course, language)}
            </Link>
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">{course.platform}</span>
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
            {getInitials(review.author)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {getReviewAuthor(review, language)}
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {formatReviewDate(review, language)}
            </p>
          </div>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-[11px] font-medium",
            statusClasses[review.status],
          )}
        >
          {review.status === "Completado"
            ? copy.statuses.completedLong
            : copy.statuses[review.status]}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-2.5">
        <StarRating value={review.rating} size="sm" />
        <span className="font-mono text-xs font-semibold text-foreground">{review.rating}.0</span>
      </div>

      <p className="mt-4 text-sm leading-6 text-foreground/85">{content.comment}</p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl bg-success/6 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-success">
            <Check className="size-3.5" aria-hidden="true" /> {copy.review.pros}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{content.pros}</p>
        </div>
        <div className="rounded-xl bg-warning/6 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-warning">
            <Minus className="size-3.5" aria-hidden="true" /> {copy.review.cons}
          </p>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">{content.cons}</p>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4">
        <span className="text-[11px] text-muted-foreground">{copy.review.helpfulQuestion}</span>
        <button
          type="button"
          onClick={() => toggleHelpful(review.id)}
          aria-pressed={isHelpful}
          className={cn(
            "inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors",
            isHelpful
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border text-muted-foreground hover:border-primary/30 hover:text-foreground",
          )}
        >
          <ThumbsUp className={cn("size-3.5", isHelpful && "fill-current")} aria-hidden="true" />
          {copy.review.helpful.replace("{count}", String(review.helpful))}
        </button>
      </div>
    </article>
  );
}
