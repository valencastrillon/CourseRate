import { Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookOpen, Clock3, ExternalLink, PenLine } from "lucide-react";

import { courseAccentClasses } from "@/components/course-card";
import { ReviewCard } from "@/components/review-card";
import { StarRating } from "@/components/star-rating";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import {
  getCourseDuration,
  getCourseInstructor,
  getCourseTitle,
  getCourseVerdict,
} from "@/lib/translations";
import { cn } from "@/lib/utils";

export function CourseDetail({ courseId }: { courseId: string }) {
  const { courses, reviews, openReviewComposer } = useCourseRate();
  const { copy, language } = useLanguage();
  const course = courses.find((item) => item.id === courseId);

  if (!course) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <BookOpen className="size-10 text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-5 font-display text-3xl font-bold">{copy.course.notFound}</h1>
        <p className="mt-3 text-muted-foreground">{copy.course.notFoundDescription}</p>
        <Link
          to="/"
          className="mt-6 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
        >
          {copy.course.backCatalog}
        </Link>
      </main>
    );
  }

  const courseReviews = reviews
    .filter((review) => review.courseId === course.id)
    .sort((a, b) => b.timestamp - a.timestamp);
  const title = getCourseTitle(course, language);
  const tags = [
    copy.levels[course.level],
    copy.prices[course.price],
    ...(course.practical ? [copy.common.practical] : []),
  ];
  const metrics = [
    { label: copy.course.contentQuality, value: course.metrics.content },
    { label: copy.course.updatedMaterial, value: course.metrics.updated },
    { label: copy.course.valueForMoney, value: course.metrics.value },
  ];

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        {copy.course.backCourses}
      </Link>

      <section className="relative isolate mt-6 overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-panel sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-16 -top-20 -z-10 size-72 rounded-full bg-primary/10 blur-3xl" />
        <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
          <div className="min-w-0">
            <div className="flex items-start gap-4 sm:gap-5">
              <div
                className={cn(
                  "grid size-14 shrink-0 place-items-center rounded-2xl font-display text-lg font-bold sm:size-16",
                  courseAccentClasses[course.accent],
                )}
                aria-hidden="true"
              >
                {course.monogram}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{course.platform}</span>
                  <span aria-hidden="true">·</span>
                  <span>{copy.categories[course.category]}</span>
                </div>
                <h1 className="mt-2 text-balance font-display text-3xl font-bold leading-tight tracking-[-0.035em] sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  {copy.course.taughtBy.replace(
                    "{instructor}",
                    getCourseInstructor(course, language),
                  )}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                <Clock3 className="size-3.5" aria-hidden="true" />{" "}
                {getCourseDuration(course, language)}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 lg:min-w-56 lg:items-end">
            <div className="flex items-center gap-3 lg:flex-col lg:items-end lg:gap-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-4xl font-bold text-foreground">
                  {course.rating.toFixed(1)}
                </span>
                <span className="text-sm text-muted-foreground">/ 5</span>
              </div>
              <div>
                <StarRating value={course.rating} size="lg" />
                <p className="mt-1.5 text-xs text-muted-foreground lg:text-right">
                  {course.reviewCount.toLocaleString(language === "es" ? "es-ES" : "en-US")}{" "}
                  {copy.common.reviews}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={course.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-medium transition-colors hover:border-primary/40 hover:bg-muted"
              >
                {copy.course.goToCourse} <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => openReviewComposer(course.id)}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
              >
                <PenLine className="size-4" aria-hidden="true" /> {copy.nav.writeReview}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="course-reviews-heading">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {copy.course.realExperiences}
              </p>
              <h2
                id="course-reviews-heading"
                className="mt-2 font-display text-2xl font-bold tracking-tight"
              >
                {copy.course.communityOpinions}
              </h2>
            </div>
            <span className="text-xs text-muted-foreground">
              {courseReviews.length} {copy.course.featuredOpinions}
            </span>
          </div>
          <div className="mt-5 space-y-5">
            {courseReviews.map((review) => (
              <ReviewCard key={review.id} review={review} course={course} />
            ))}
          </div>
          <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-primary/20 bg-primary/6 p-5 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display font-semibold">{copy.course.tookCourse}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{copy.course.helpOthers}</p>
            </div>
            <button
              type="button"
              onClick={() => openReviewComposer(course.id)}
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
            >
              {copy.course.shareOpinion} <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        <aside className="space-y-5 lg:sticky lg:top-28">
          <section
            className="rounded-2xl border border-border bg-card p-5 shadow-card"
            aria-labelledby="rating-breakdown-heading"
          >
            <h2 id="rating-breakdown-heading" className="font-display text-lg font-semibold">
              {copy.course.ratingBreakdown}
            </h2>
            <div className="mt-5 space-y-3">
              {course.distribution.map((item) => (
                <div key={item.stars} className="grid grid-cols-[32px_1fr_42px] items-center gap-3">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    {item.stars} <span className="text-warning">★</span>
                  </span>
                  <div className="h-2 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-warning transition-[width] duration-500"
                      style={{ width: `${Math.max(0, Math.min(100, item.percentage))}%` }}
                    />
                  </div>
                  <span className="text-right font-mono text-[11px] text-muted-foreground">
                    {item.percentage.toFixed(item.percentage % 1 === 0 ? 0 : 1)}%
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section
            className="rounded-2xl border border-border bg-card p-5 shadow-card"
            aria-labelledby="course-metrics-heading"
          >
            <h2 id="course-metrics-heading" className="font-display text-lg font-semibold">
              {copy.course.metricsTitle}
            </h2>
            <div className="mt-5 space-y-5">
              {metrics.map((metric) => (
                <div key={metric.label}>
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="text-muted-foreground">{metric.label}</span>
                    <span className="font-mono font-semibold text-foreground">
                      {metric.value.toFixed(1)}
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(metric.value / 5) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-secondary/50 p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              {copy.course.quickVerdict}
            </p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              “{getCourseVerdict(course, language)}”
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
