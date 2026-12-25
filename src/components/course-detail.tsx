import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, ExternalLink, PenLine, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { CourseComments } from "@/components/course-comments";
import { StarRating } from "@/components/star-rating";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { courseOptions } from "@/lib/catalog-queries";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import { deleteOwnerCourse } from "@/lib/catalog.functions";
import { getCourseTitle, getCourseInstructor, getCourseVerdict } from "@/lib/translations";

export function CourseDetail({ courseId }: { courseId: string }) {
  const { openReviewComposer, isAdmin } = useCourseRate();
  const courseQuery = useQuery(courseOptions(courseId));
  const { copy, language } = useLanguage();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteOwnerCourse);
  const deletion = useMutation({
    mutationFn: remove,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
      setConfirmDelete(false);
      await navigate({ to: "/" });
      queryClient.removeQueries({ queryKey: ["course", courseId] });
      queryClient.removeQueries({ queryKey: ["comments", courseId] });
    },
    onError: () => toast.error(copy.personal.error),
  });
  if (courseQuery.isError) throw courseQuery.error;
  const course = courseQuery.data;
  if (!course)
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <BookOpen className="size-10 text-muted-foreground" />
        <h1 className="mt-5 font-display text-3xl font-bold">{copy.course.notFound}</h1>
        <p className="mt-3 text-muted-foreground">{copy.course.notFoundDescription}</p>
        <Link to="/" className="mt-6 rounded-xl bg-primary px-5 py-3 text-primary-foreground">
          {copy.course.backCatalog}
        </Link>
      </main>
    );
  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <ArrowLeft className="size-4" />
        {copy.course.backCourses}
      </Link>
      <section className="mt-6 rounded-3xl border border-border bg-card p-6 shadow-panel sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-primary">
              {course.platform} · {copy.categories[course.category]}
            </p>
            <h1 className="mt-3 font-display text-3xl font-bold sm:text-4xl">
              {getCourseTitle(course, language)}
            </h1>
            <p className="mt-3 text-sm text-muted-foreground">
              {copy.course.taughtBy.replace("{instructor}", getCourseInstructor(course, language))}
            </p>
            {course.isExample && (
              <p className="mt-4 rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary">
                {copy.personal.exampleNote}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground">
              {course.isExample ? copy.personal.example : copy.personal.myRating}
            </p>
            {course.rating > 0 ? (
              <>
                <p className="font-display text-4xl font-bold">
                  {course.rating.toFixed(1)}{" "}
                  <span className="text-sm text-muted-foreground">/ 5</span>
                </p>
                <StarRating value={course.rating} size="lg" />
              </>
            ) : (
              <p>{copy.personal.unrated}</p>
            )}
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {course.url && (
            <a
              href={course.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm"
            >
              {copy.course.goToCourse}
              <ExternalLink className="size-4" />
            </a>
          )}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => openReviewComposer(course.id)}
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
              >
                <PenLine className="size-4" />
                {copy.personal.edit}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm text-warning"
              >
                <Trash2 className="size-4" />
                {copy.personal.delete}
              </button>
            </>
          )}
        </div>
      </section>
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <CourseComments key={courseId} courseId={courseId} />
        <aside className="rounded-2xl border border-border bg-card p-5 shadow-card lg:sticky lg:top-28">
          <h2 className="font-display text-lg font-semibold">
            {course.isExample ? copy.personal.example : copy.personal.ownerReview}
          </h2>
          {course.ownerStatus && (
            <p className="mt-3 text-xs text-primary">{copy.statuses[course.ownerStatus]}</p>
          )}
          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6 text-muted-foreground">
            {getCourseVerdict(course, language) || copy.personal.noVerdict}
          </p>
          {course.ownerPros && (
            <div className="mt-5 rounded-xl bg-success/6 p-4">
              <h3 className="text-xs font-semibold text-success">{copy.review.pros}</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
                {course.ownerPros}
              </p>
            </div>
          )}
          {course.ownerCons && (
            <div className="mt-4 rounded-xl bg-warning/6 p-4">
              <h3 className="text-xs font-semibold text-warning">{copy.review.cons}</h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">
                {course.ownerCons}
              </p>
            </div>
          )}
        </aside>
      </div>
      <Dialog open={confirmDelete && isAdmin} onOpenChange={setConfirmDelete}>
        <DialogContent closeLabel={copy.common.close} className="rounded-2xl bg-card">
          <DialogHeader className="pr-10">
            <DialogTitle>{copy.personal.deleteTitle}</DialogTitle>
            <DialogDescription>{copy.personal.deleteDescription}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-xl border border-border px-4 py-2"
            >
              {copy.personal.cancel}
            </button>
            <button
              type="button"
              disabled={deletion.isPending}
              onClick={() => deletion.mutate({ data: { courseId } })}
              className="rounded-xl bg-destructive px-4 py-2 text-destructive-foreground"
            >
              {copy.personal.delete}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </main>
  );
}
