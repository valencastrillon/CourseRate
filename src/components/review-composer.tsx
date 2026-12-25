import { useEffect, useRef, useState, type FormEvent } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Send, Star } from "lucide-react";
import { toast } from "sonner";

import { FieldError, FormErrorAlert } from "@/components/form-error";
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
import {
  getFieldErrorMessage,
  getFieldErrorProps,
  getFormErrorMessage,
  mapOwnerCourseIssues,
  type FieldErrors,
  type FormErrorCode,
  type OwnerCourseField,
} from "@/lib/form-errors";
import { useLanguage } from "@/lib/language-context";
import { ownerCourseSchema } from "@/lib/personal-courses";
import { getCourseInstructor, getCourseTitle } from "@/lib/translations";
import { cn } from "@/lib/utils";

const fieldClassName =
  "mt-2 h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm text-foreground transition placeholder:text-muted-foreground read-only:opacity-70";
const textAreaClassName =
  "mt-2 min-h-24 w-full resize-y rounded-xl border border-input bg-background px-3.5 py-3 text-sm leading-6 text-foreground transition placeholder:text-muted-foreground";

const COMPOSER_FIELD_ORDER: OwnerCourseField[] = [
  "courseName",
  "platform",
  "instructor",
  "category",
  "courseUrl",
  "rating",
  "status",
  "pros",
  "cons",
  "comment",
];

const COMPOSER_CONTROL_IDS: Record<OwnerCourseField, string> = {
  courseName: "composer-course-name",
  platform: "composer-platform",
  instructor: "composer-instructor",
  category: "composer-category",
  courseUrl: "composer-course-url",
  rating: "composer-rating-1",
  status: "composer-status-Completado",
  pros: "composer-pros",
  cons: "composer-cons",
  comment: "composer-comment",
};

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
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<OwnerCourseField>>({});
  const [formErrorCode, setFormErrorCode] = useState<FormErrorCode | null>(null);

  const languageRef = useRef(language);
  languageRef.current = language;

  useEffect(() => {
    if (!isComposerOpen) return;
    const activeLanguage = languageRef.current;
    formRef.current?.reset();
    setCourseName(selectedCourse ? getCourseTitle(selectedCourse, activeLanguage) : "");
    setPlatform(selectedCourse?.platform ?? "");
    setInstructor(selectedCourse ? getCourseInstructor(selectedCourse, activeLanguage) : "");
    setCategory(selectedCourse?.category ?? "Programación");
    setRating(selectedCourse?.isExample ? 0 : (selectedCourse?.rating ?? 0));
    setHoveredRating(0);
    setStatus(selectedCourse?.ownerStatus ?? "Completado");
    setFieldErrors({});
    setFormErrorCode(null);
  }, [isComposerOpen, selectedCourse]);

  function clearFieldError(field: OwnerCourseField) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      if (Object.keys(next).length === 0 && formErrorCode === "validation") {
        setFormErrorCode(null);
      }
      return next;
    });
  }

  function focusFirstInvalidField(errors: FieldErrors<OwnerCourseField>) {
    const firstField = COMPOSER_FIELD_ORDER.find((field) => Boolean(errors[field]));
    if (!firstField) return;
    const control = formRef.current?.querySelector<HTMLElement>(
      `#${COMPOSER_CONTROL_IDS[firstField]}`,
    );
    if (!control) return;
    control.focus();
    control.scrollIntoView?.({ block: "nearest", behavior: "smooth" });
  }

  function handleCourseNameChange(value: string) {
    setCourseName(value);
    clearFieldError("courseName");
    const matchingCourse = courses.find(
      (course) =>
        course.title.toLowerCase() === value.trim().toLowerCase() ||
        getCourseTitle(course, language).toLowerCase() === value.trim().toLowerCase(),
    );
    if (matchingCourse) {
      setPlatform(matchingCourse.platform);
      setInstructor(getCourseInstructor(matchingCourse, language));
      setCategory(matchingCourse.category);
      clearFieldError("platform");
      clearFieldError("instructor");
      clearFieldError("category");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormErrorCode(null);

    const formData = new FormData(event.currentTarget);
    const matchingCourse = courses.find(
      (course) =>
        course.title.toLowerCase() === courseName.trim().toLowerCase() ||
        getCourseTitle(course, language).toLowerCase() === courseName.trim().toLowerCase(),
    );
    const payload = {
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
    };

    const parsed = ownerCourseSchema.safeParse(payload);
    if (!parsed.success) {
      const nextFieldErrors = mapOwnerCourseIssues(parsed.error);
      setFieldErrors(nextFieldErrors);
      setFormErrorCode("validation");
      focusFirstInvalidField(nextFieldErrors);
      return;
    }

    try {
      const result = await addReview(payload);
      if (!result.ok) {
        const nextFieldErrors = result.fieldErrors ?? {};
        setFieldErrors(nextFieldErrors);
        setFormErrorCode(result.code);
        focusFirstInvalidField(nextFieldErrors);
        return;
      }

      closeReviewComposer();
      toast.success(copy.personal.saved);
      navigate({ to: "/cursos/$courseId", params: { courseId: result.courseId } });
    } catch {
      setFormErrorCode("unknown");
      toast.error(copy.personal.error);
    }
  }

  const displayedRating = hoveredRating || rating;
  const formErrorMessage = getFormErrorMessage(copy, formErrorCode);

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

        <form
          ref={formRef}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 px-6 py-6 sm:px-7"
        >
          <section aria-labelledby="review-course-heading">
            <h3 id="review-course-heading" className="text-sm font-semibold text-foreground">
              {copy.composer.aboutCourse}
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
                {copy.composer.courseName} <span className="text-primary">*</span>
                <input
                  id="composer-course-name"
                  value={courseName}
                  onChange={(event) => handleCourseNameChange(event.target.value)}
                  maxLength={200}
                  list="course-suggestions"
                  placeholder={copy.composer.courseNamePlaceholder}
                  className={cn(fieldClassName, fieldErrors.courseName && "border-warning")}
                  {...getFieldErrorProps(
                    "composer-course-name-error",
                    Boolean(fieldErrors.courseName),
                  )}
                />
                <datalist id="course-suggestions">
                  {courses.map((course) => (
                    <option key={course.id} value={getCourseTitle(course, language)} />
                  ))}
                </datalist>
                <FieldError
                  id="composer-course-name-error"
                  message={getFieldErrorMessage(copy, fieldErrors.courseName)}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.platform} <span className="text-primary">*</span>
                <input
                  id="composer-platform"
                  value={platform}
                  onChange={(event) => {
                    setPlatform(event.target.value);
                    clearFieldError("platform");
                  }}
                  maxLength={100}
                  placeholder={copy.composer.platformPlaceholder}
                  className={cn(fieldClassName, fieldErrors.platform && "border-warning")}
                  {...getFieldErrorProps("composer-platform-error", Boolean(fieldErrors.platform))}
                />
                <FieldError
                  id="composer-platform-error"
                  message={getFieldErrorMessage(copy, fieldErrors.platform)}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.instructor}
                <input
                  id="composer-instructor"
                  value={instructor}
                  onChange={(event) => {
                    setInstructor(event.target.value);
                    clearFieldError("instructor");
                  }}
                  maxLength={150}
                  placeholder={copy.composer.instructorPlaceholder}
                  className={cn(fieldClassName, fieldErrors.instructor && "border-warning")}
                  {...getFieldErrorProps(
                    "composer-instructor-error",
                    Boolean(fieldErrors.instructor),
                  )}
                />
                <FieldError
                  id="composer-instructor-error"
                  message={getFieldErrorMessage(copy, fieldErrors.instructor)}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.category}
                <Select
                  value={category}
                  onValueChange={(value) => {
                    setCategory(value as CourseCategory);
                    clearFieldError("category");
                  }}
                >
                  <SelectTrigger
                    id="composer-category"
                    className={cn(fieldClassName, fieldErrors.category && "border-warning")}
                    aria-label={copy.composer.categoryLabel}
                    {...getFieldErrorProps(
                      "composer-category-error",
                      Boolean(fieldErrors.category),
                    )}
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
                <FieldError
                  id="composer-category-error"
                  message={getFieldErrorMessage(copy, fieldErrors.category)}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.courseUrl}{" "}
                <span className="font-normal">{copy.composer.optional}</span>
                <input
                  id="composer-course-url"
                  name="courseUrl"
                  type="url"
                  defaultValue={selectedCourse?.url ?? ""}
                  onChange={() => clearFieldError("courseUrl")}
                  placeholder="https://…"
                  className={cn(fieldClassName, fieldErrors.courseUrl && "border-warning")}
                  {...getFieldErrorProps(
                    "composer-course-url-error",
                    Boolean(fieldErrors.courseUrl),
                  )}
                />
                <FieldError
                  id="composer-course-url-error"
                  message={getFieldErrorMessage(copy, fieldErrors.courseUrl)}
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
                  {...getFieldErrorProps("composer-rating-error", Boolean(fieldErrors.rating))}
                >
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      id={`composer-rating-${value}`}
                      type="button"
                      onMouseEnter={() => setHoveredRating(value)}
                      onFocus={() => setHoveredRating(value)}
                      onBlur={() => setHoveredRating(0)}
                      onClick={() => {
                        setRating(value);
                        clearFieldError("rating");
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
                <FieldError
                  id="composer-rating-error"
                  message={getFieldErrorMessage(copy, fieldErrors.rating)}
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  {copy.composer.courseStatus}
                </p>
                <div
                  className="mt-2 grid grid-cols-3 rounded-xl bg-background p-1"
                  role="group"
                  aria-label={copy.composer.courseStatus}
                  {...getFieldErrorProps("composer-status-error", Boolean(fieldErrors.status))}
                >
                  {(["Completado", "En curso", "Abandonado"] as const).map((item) => (
                    <button
                      key={item}
                      id={`composer-status-${item.replace(/\s+/g, "-")}`}
                      type="button"
                      onClick={() => {
                        setStatus(item);
                        clearFieldError("status");
                      }}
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
                <FieldError
                  id="composer-status-error"
                  message={getFieldErrorMessage(copy, fieldErrors.status)}
                />
              </div>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.prosLabel}
                <textarea
                  id="composer-pros"
                  name="pros"
                  maxLength={2000}
                  defaultValue={selectedCourse?.ownerPros ?? ""}
                  onChange={() => clearFieldError("pros")}
                  placeholder={copy.composer.prosPlaceholder}
                  className={cn(textAreaClassName, fieldErrors.pros && "border-warning")}
                  {...getFieldErrorProps("composer-pros-error", Boolean(fieldErrors.pros))}
                />
                <FieldError
                  id="composer-pros-error"
                  message={getFieldErrorMessage(copy, fieldErrors.pros)}
                />
              </label>
              <label className="text-xs font-medium text-muted-foreground">
                {copy.composer.consLabel}
                <textarea
                  id="composer-cons"
                  name="cons"
                  maxLength={2000}
                  defaultValue={selectedCourse?.ownerCons ?? ""}
                  onChange={() => clearFieldError("cons")}
                  placeholder={copy.composer.consPlaceholder}
                  className={cn(textAreaClassName, fieldErrors.cons && "border-warning")}
                  {...getFieldErrorProps("composer-cons-error", Boolean(fieldErrors.cons))}
                />
                <FieldError
                  id="composer-cons-error"
                  message={getFieldErrorMessage(copy, fieldErrors.cons)}
                />
              </label>
            </div>
            <label className="mt-4 block text-xs font-medium text-muted-foreground">
              {copy.composer.commentLabel} <span className="text-primary">*</span>
              <textarea
                id="composer-comment"
                name="comment"
                maxLength={4000}
                defaultValue={selectedCourse?.isExample ? "" : (selectedCourse?.verdict ?? "")}
                onChange={() => clearFieldError("comment")}
                placeholder={copy.composer.commentPlaceholder}
                className={cn(
                  textAreaClassName,
                  "min-h-28",
                  fieldErrors.comment && "border-warning",
                )}
                {...getFieldErrorProps("composer-comment-error", Boolean(fieldErrors.comment))}
              />
              <FieldError
                id="composer-comment-error"
                message={getFieldErrorMessage(copy, fieldErrors.comment)}
              />
            </label>
          </section>

          <FormErrorAlert message={formErrorMessage} />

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
