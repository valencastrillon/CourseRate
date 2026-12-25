import { useEffect, useRef, useState, type FormEvent } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { catalogOptions, courseOptions } from "@/lib/catalog-queries";
import { COURSE_CATEGORIES, type CourseCategory, type ReviewStatus } from "@/lib/courses";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import { getCourseInstructor, getCourseTitle } from "@/lib/translations";
import { cn } from "@/lib/utils";

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition placeholder:text-muted-foreground/60 read-only:opacity-70";
const textAreaClassName =
  "mt-2 min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-sm leading-6 text-foreground transition placeholder:text-muted-foreground/60";

export function ReviewComposer() {
  const navigate = useNavigate();
  const formRef = useRef<HTMLFormElement>(null);
  const { isComposerOpen, composerCourseId, closeReviewComposer, addReview, isSaving } =
    useCourseRate();
  const selectedCourseQuery = useQuery({
    ...courseOptions(composerCourseId ?? ""),
    enabled: isComposerOpen && Boolean(composerCourseId),
  });
  const catalogQuery = useInfiniteQuery({
    ...catalogOptions(),
    enabled: isComposerOpen,
  });
  const courses = catalogQuery.data?.pages.flatMap((page) => page.courses) ?? [];
  const selectedCourse =
    selectedCourseQuery.data ??
    (composerCourseId ? courses.find((course) => course.id === composerCourseId) : undefined);
  const { copy, language } = useLanguage();
  const [courseName, setCourseName] = useState("");
  const [platform, setPlatform] = useState("");
  const [instructor, setInstructor] = useState("");
  const [category, setCategory] = useState<CourseCategory>("Programación");
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [status, setStatus] = useState<ReviewStatus>("Completado");
  const anonymous = false;
  const [ratingError, setRatingError] = useState(false);

  useEffect(() => {
    if (!isComposerOpen) return;
    formRef.current?.reset();
    setCourseName(selectedCourse ? getCourseTitle(selectedCourse, language) : "");
    setPlatform(selectedCourse?.platform ?? "");
    setInstructor(selectedCourse ? getCourseInstructor(selectedCourse, language) : "");
    setCategory(selectedCourse?.category ?? "Programación");
    setRating(selectedCourse?.isExample ? 0 : (selectedCourse?.rating ?? 0));
    setHoveredRating(0);
    setStatus(selectedCourse?.ownerStatus ?? "Completado");
    setRatingError(false);
  }, [isComposerOpen, selectedCourse, language]);

  function handleCourseNameChange(value: string) {
    setCourseName(value);
    const matchingCourse = courses.find(
      (course) =>
        course.title.toLowerCase() === value.trim().toLowerCase() ||
        getCourseTitle(course, language).toLowerCase() === value.trim().toLowerCase(),
    );
    if (matchingCourse) {
      setPlatform(matchingCourse.platform);
      setInstructor(getCourseInstructor(matchingCourse, language));
      setCategory(matchingCourse.category);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (rating === 0) {
      setRatingError(true);
      return;
    }

    const formData = new FormData(event.currentTarget);
    const matchingCourse = courses.find(
      (course) =>
        course.title.toLowerCase() === courseName.trim().toLowerCase() ||
        getCourseTitle(course, language).toLowerCase() === courseName.trim().toLowerCase(),
    );
    try {
      const courseId = await addReview({
        ...(selectedCourse ? { courseId: selectedCourse.id } : {}),
        courseName: matchingCourse?.title ?? courseName,
        platform,
        instructor,
        category,
        courseUrl: String(formData.get("courseUrl") ?? ""),
        rating,
        status,
        pros: String(formData.get("pros") ?? ""),
        cons: String(formData.get("cons") ?? ""),
        comment: String(formData.get("comment") ?? ""),
        anonymous,
        author: String(formData.get("author") ?? ""),
      });

      closeReviewComposer();
      toast.success(copy.personal.saved);
      navigate({ to: "/cursos/$courseId", params: { courseId } });
    } catch {
      toast.error(copy.personal.error);
    }
  }

  const displayedRating = hoveredRating || rating;

  return (
    <Dialog
      open={isComposerOpen}
      onOpenChange={(open) => {
        if (!open) closeReviewComposer();
      }}
    >
      <DialogContent
        className="max-h-[92vh] max-w-2xl gap-0 overflow-y-auto rounded-2xl border-border bg-card p-0 shadow-panel"
        closeLabel={copy.common.close}
      >
        <div className="border-b border-border px-6 py-5 pr-14 sm:pl-7">
          <DialogHeader>
            <DialogTitle className="font-display text-xl">{copy.composer.title}</DialogTitle>
            <DialogDescription className="mt-1 leading-5">
              {copy.composer.description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-6 px-6 py-6 sm:px-7">
          <section aria-labelledby="review-course-heading">
            <h3 id="review-course-heading" className="text-sm font-semibold text-foreground">
              {copy.composer.aboutCourse}
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
                {copy.composer.courseName} <span className="text-primary">*</span>
                <input
                  required
                  value={courseName}
                  onChange={(event) => handleCourseNameChange(event.target.value)}

                  list="course-suggestions"
                  placeholder={copy.composer.courseNamePlaceholder}
                  className={fieldClassName}
                />
                <datalist id="course-suggestions">
                  {courses.map((course) => (
                    <option key={course.id} value={getCourseTitle(course, language)} />
                  ))}
                </datalist>
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.platform} <span className="text-primary">*</span>
                <input
                  required
                  value={platform}
                  onChange={(event) => setPlatform(event.target.value)}

                  placeholder={copy.composer.platformPlaceholder}
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.instructor}
                <input
                  value={instructor}
                  onChange={(event) => setInstructor(event.target.value)}

                  placeholder={copy.composer.instructorPlaceholder}
                  className={fieldClassName}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.category}
                <Select
                  value={category}
                  onValueChange={(value) => setCategory(value as CourseCategory)}
                >
                  <SelectTrigger
                    className={fieldClassName}
                    aria-label={copy.composer.categoryLabel}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {COURSE_CATEGORIES.map((item) => (
                      <SelectItem key={item} value={item}>
                        {copy.categories[item]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.courseUrl}{" "}
                <span className="font-normal">{copy.composer.optional}</span>
                <input
                  name="courseUrl"
                  type="url"
                  defaultValue={selectedCourse?.url ?? ""}

                  placeholder="https://…"
                  className={fieldClassName}
                />
              </label>
            </div>
          </section>

          <section
            aria-labelledby="review-experience-heading"
            className="border-t border-border pt-6"
          >
            <h3 id="review-experience-heading" className="text-sm font-semibold text-foreground">
              {copy.composer.experience}
            </h3>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {copy.composer.overallRating} <span className="text-primary">*</span>
                </p>
                <div
                  className="mt-2 flex items-center gap-1"
                  onMouseLeave={() => setHoveredRating(0)}
                  role="group"
                  aria-label={copy.composer.overallRating}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onMouseEnter={() => setHoveredRating(value)}
                      onFocus={() => setHoveredRating(value)}
                      onBlur={() => setHoveredRating(0)}
                      onClick={() => {
                        setRating(value);
                        setRatingError(false);
                      }}
                      aria-label={copy.composer.rateWith
                        .replace("{value}", String(value))
                        .replace(
                          "{stars}",
                          value === 1 ? copy.composer.oneStar : copy.composer.manyStars,
                        )}
                      aria-pressed={rating === value}
                      className="grid size-9 place-items-center rounded-lg transition-colors hover:bg-muted"
                    >
                      <Star
                        className={cn(
                          "size-6 transition-colors",
                          value <= displayedRating
                            ? "fill-warning text-warning"
                            : "text-muted-foreground/35",
                        )}
                        strokeWidth={1.7}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
                {ratingError ? (
                  <p className="mt-1 text-xs text-warning" role="alert">
                    {copy.composer.ratingError}
                  </p>
                ) : null}
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {copy.composer.courseStatus}
                </p>
                <div
                  className="mt-2 grid grid-cols-3 rounded-xl bg-background p-1"
                  role="group"
                  aria-label={copy.composer.courseStatus}
                >
                  {(["Completado", "En curso", "Abandonado"] as const).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setStatus(item)}
                      aria-pressed={status === item}
                      className={cn(
                        "rounded-lg px-2 py-2 text-[11px] font-medium transition-colors",
                        status === item
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {copy.statuses[item]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.prosLabel} <span className="text-primary">*</span>
                <textarea
                  required
                  minLength={10}
                  name="pros"
                  defaultValue={selectedCourse?.ownerPros ?? ""}
                  placeholder={copy.composer.prosPlaceholder}
                  className={textAreaClassName}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.consLabel} <span className="text-primary">*</span>
                <textarea
                  required
                  minLength={10}
                  name="cons"
                  defaultValue={selectedCourse?.ownerCons ?? ""}
                  placeholder={copy.composer.consPlaceholder}
                  className={textAreaClassName}
                />
              </label>
            </div>
            <label className="mt-4 block text-xs font-medium text-muted-foreground">
              {copy.composer.commentLabel} <span className="text-primary">*</span>
              <textarea
                required
                minLength={20}
                name="comment"
                defaultValue={selectedCourse?.isExample ? "" : (selectedCourse?.verdict ?? "")}
                placeholder={copy.composer.commentPlaceholder}
                className={cn(textAreaClassName, "min-h-28")}
              />
            </label>
          </section>

          <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] leading-4 text-muted-foreground">{copy.personal.ownerNote}</p>
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-glow transition-colors hover:bg-primary-hover"
            >
              <Send className="size-4" aria-hidden="true" />
              {copy.personal.save}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
