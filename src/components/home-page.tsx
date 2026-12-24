import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Check, SearchX, SlidersHorizontal, Sparkles } from "lucide-react";

import { CourseCard } from "@/components/course-card";
import { ReviewCard } from "@/components/review-card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { COURSE_CATEGORIES, filterCourses } from "@/lib/courses";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import { getCourseSearchText } from "@/lib/translations";
import { cn } from "@/lib/utils";

const FILTER_CATEGORIES = ["Todas", ...COURSE_CATEGORIES] as const;

export function HomePage({
  query,
  category,
  minRating: rawMinRating,
}: {
  query: string;
  category: string;
  minRating: number;
}) {
  const navigate = useNavigate({ from: "/" });
  const { courses, reviews, openReviewComposer, isAdmin, hasMoreCourses, loadMoreCourses } =
    useCourseRate();
  const { copy, language } = useLanguage();
  const activeCategory = FILTER_CATEGORIES.find((item) => item === category) ?? "Todas";
  const minRating = Number.isFinite(rawMinRating) ? Math.max(0, Math.min(5, rawMinRating)) : 0;
  const filteredCourses = filterCourses(courses, {
    query,
    category: activeCategory,
    minRating,
    getLocalizedSearchText: (course) => getCourseSearchText(course, language),
  }).sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
  const filteredCourseIds = new Set(filteredCourses.map((course) => course.id));
  const recentReviews = reviews
    .filter((review) => filteredCourseIds.has(review.courseId))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 6);
  const hasFilters = Boolean(query.trim()) || activeCategory !== "Todas" || minRating > 0;
  const totalReviews = courses.reduce((total, course) => total + course.reviewCount, 0);

  function handleCategory(value: string) {
    navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (value === "Todas") delete next.categoria;
        else next.categoria = value;
        return next;
      },
    });
  }

  function handleRating(value: string) {
    const rating = Number(value);
    navigate({
      to: ".",
      replace: true,
      search: (prev) => {
        const next = { ...prev };
        if (rating === 0) delete next.estrellas;
        else next.estrellas = rating;
        return next;
      },
    });
  }

  function clearFilters() {
    navigate({ to: "/", search: {} });
  }

  return (
    <main>
      <section className="relative isolate overflow-clip border-b border-border">
        <div className="pointer-events-none absolute -left-24 top-0 -z-10 size-80 rounded-full bg-primary/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 -z-10 size-72 rounded-full bg-info/8 blur-3xl" />
        <div className="hero-grid pointer-events-none absolute inset-0 -z-20" />
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.4fr_0.8fr] lg:px-8 lg:py-20">
          <div className="animate-enter">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/8 px-3 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="size-3.5" aria-hidden="true" />
              {copy.home.badge}
            </div>
            <h1 className="mt-5 max-w-3xl text-balance font-display text-4xl font-bold leading-[1.08] tracking-[-0.04em] text-foreground sm:text-5xl lg:text-6xl">
              {copy.home.titleStart} <span className="text-primary">{copy.home.titleAccent}</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
              {copy.home.description}
            </p>
          </div>

          <aside className="animate-enter-delay rounded-2xl border border-border bg-card/85 p-6 shadow-panel backdrop-blur-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
              {copy.home.houseRule}
            </p>
            <h2 className="mt-3 font-display text-xl font-semibold tracking-tight">
              {copy.home.houseTitle}
            </h2>
            <ul className="mt-5 space-y-4">
              {copy.home.rules.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-3 text-sm leading-6 text-muted-foreground"
                >
                  <span className="mt-1 grid size-5 shrink-0 place-items-center rounded-full bg-success/12 text-success">
                    <Check className="size-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-5">
              <div>
                <p className="font-display text-2xl font-bold text-foreground">{courses.length}</p>
                <p className="text-xs text-muted-foreground">{copy.home.featuredCourses}</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-foreground">
                  {courses.filter((course) => !course.isExample && course.rating > 0).length}
                </p>
                <p className="text-xs text-muted-foreground">{copy.personal.myRating}</p>
              </div>
            </div>
          </aside>

          <div
            className="animate-enter-delay -mt-4 flex flex-wrap gap-2 lg:col-span-2"
            aria-label={copy.home.categoryFilter}
          >
            {FILTER_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => handleCategory(item)}
                aria-pressed={activeCategory === item}
                className={cn(
                  "rounded-full border px-3.5 py-2 text-xs font-medium transition-all",
                  activeCategory === item
                    ? "border-primary bg-primary text-primary-foreground shadow-glow"
                    : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                )}
              >
                {item === "Todas" ? copy.categories.all : copy.categories[item]}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <section aria-labelledby="top-courses-heading">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                {copy.home.explore}
              </p>
              <h2
                id="top-courses-heading"
                className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl"
              >
                {hasFilters ? copy.home.filteredCourses : copy.home.topCourses}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {filteredCourses.length}{" "}
                {filteredCourses.length === 1 ? copy.home.oneCourse : copy.home.manyCourses}
                {query.trim() ? ` ${copy.home.forQuery.replace("{query}", query.trim())}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <SlidersHorizontal className="size-4 text-muted-foreground" aria-hidden="true" />
              <Select value={String(minRating)} onValueChange={handleRating}>
                <SelectTrigger
                  className="h-10 w-48 rounded-xl bg-card"
                  aria-label={copy.home.starFilter}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">{copy.home.allStars}</SelectItem>
                  <SelectItem value="4.5">{copy.home.stars45}</SelectItem>
                  <SelectItem value="4">{copy.home.stars4}</SelectItem>
                  <SelectItem value="3">{copy.home.stars3}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {filteredCourses.length > 0 ? (
            <div className="mt-7 grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-2 xl:grid-cols-3">
              {filteredCourses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="mt-7 rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
              <SearchX className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
              <h3 className="mt-4 font-display text-lg font-semibold">{copy.home.noCourses}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                {copy.home.noCoursesDescription}
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  {copy.home.clearFilters}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => openReviewComposer()}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    {copy.personal.add} <ArrowRight className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}
          {hasMoreCourses && (
            <button
              type="button"
              onClick={loadMoreCourses}
              className="mt-5 rounded-xl border border-border px-4 py-2"
            >
              {copy.personal.more}
            </button>
          )}
        </section>

        {recentReviews.length > 0 ? (
          <section className="mt-16" aria-labelledby="recent-reviews-heading">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">
                  {copy.home.community}
                </p>
                <h2
                  id="recent-reviews-heading"
                  className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl"
                >
                  {copy.home.recentReviews}
                </h2>
              </div>
              <p className="hidden text-sm text-muted-foreground sm:block">
                {copy.home.communityNote}
              </p>
            </div>
            <div className="mt-7 grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-2">
              {recentReviews.map((review) => {
                const course = courses.find((item) => item.id === review.courseId);
                return course ? (
                  <ReviewCard key={review.id} review={review} course={course} showCourse />
                ) : null;
              })}
            </div>
          </section>
        ) : null}
      </div>
    </main>
  );
}
