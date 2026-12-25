import { useRef, useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FieldError, FormErrorAlert } from "@/components/form-error";
import { commentsOptions } from "@/lib/catalog-queries";
import { publishComment } from "@/lib/catalog.functions";
import {
  getFieldErrorMessage,
  getFieldErrorProps,
  getFormErrorMessage,
  mapCommentIssues,
  type CommentField,
  type FieldErrors,
  type FormErrorCode,
} from "@/lib/form-errors";
import { visitorCommentSchema } from "@/lib/personal-courses";
import { useLanguage } from "@/lib/language-context";
import { getInitials } from "@/lib/courses";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export function CourseComments({ courseId }: { courseId: string }) {
  const { copy, language } = useLanguage();
  const queryClient = useQueryClient();
  const query = useInfiniteQuery(commentsOptions(courseId));
  const comments = query.data?.pages.flatMap((page) => page.comments) ?? [];
  const [anonymous, setAnonymous] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors<CommentField>>({});
  const [formErrorCode, setFormErrorCode] = useState<FormErrorCode | null>(null);
  const authorRef = useRef<HTMLInputElement>(null);
  const commentRef = useRef<HTMLTextAreaElement>(null);
  const publish = useServerFn(publishComment);
  const mutation = useMutation({
    mutationFn: publish,
    onSuccess: async (result) => {
      if (!result.ok) return;
      await queryClient.invalidateQueries({ queryKey: ["comments", courseId] });
      toast.success(copy.personal.commentPublished);
    },
    onError: () => setFormErrorCode("unknown"),
  });

  function clearFieldError(field: CommentField) {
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

  function focusFirstInvalidField(errors: FieldErrors<CommentField>) {
    if (errors.author && authorRef.current) {
      authorRef.current.focus();
      return;
    }
    if (errors.comment && commentRef.current) {
      commentRef.current.focus();
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldErrors({});
    setFormErrorCode(null);
    const form = event.currentTarget;
    const data = new FormData(form);
    const payload = {
      courseId,
      anonymous,
      author: anonymous ? "" : String(data.get("author") ?? ""),
      comment: String(data.get("comment") ?? ""),
    };

    const parsed = visitorCommentSchema.safeParse(payload);
    if (!parsed.success) {
      const nextFieldErrors = mapCommentIssues(parsed.error);
      setFieldErrors(nextFieldErrors);
      setFormErrorCode("validation");
      focusFirstInvalidField(nextFieldErrors);
      return;
    }

    try {
      const result = await mutation.mutateAsync({ data: payload });
      if (!result.ok) {
        const nextFieldErrors = result.fieldErrors ?? {};
        setFieldErrors(nextFieldErrors);
        setFormErrorCode(result.code);
        focusFirstInvalidField(nextFieldErrors);
        return;
      }
      form.reset();
      setAnonymous(false);
    } catch {
      /* The mutation displays the fallback error. */
    }
  }

  const authorErrorMessage = getFieldErrorMessage(copy, fieldErrors.author);
  const commentErrorMessage = getFieldErrorMessage(copy, fieldErrors.comment);
  const formErrorMessage = getFormErrorMessage(copy, formErrorCode);

  return (
    <section aria-labelledby="course-comments-heading" className="space-y-5">
      <h2 id="course-comments-heading" className="font-display text-2xl font-bold">
        {copy.personal.comments}{" "}
        <span className="text-base text-muted-foreground">
          ({query.data?.pages[0]?.total ?? 0})
        </span>
      </h2>
      <form
        onSubmit={submit}
        noValidate
        className="space-y-4 rounded-2xl border border-border bg-card p-5"
      >
        <h3 className="font-semibold">{copy.personal.commentTitle}</h3>
        <p className="text-sm leading-6 text-muted-foreground">
          {copy.personal.commentDescription}
        </p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(event) => {
              setAnonymous(event.target.checked);
              if (event.target.checked) clearFieldError("author");
            }}
            className="size-6 shrink-0"
          />
          {copy.composer.anonymous}
        </label>
        {!anonymous && (
          <label className="block text-sm">
            {copy.composer.yourName} {copy.composer.optional}
            <input
              ref={authorRef}
              name="author"
              maxLength={80}
              onChange={() => clearFieldError("author")}
              placeholder={copy.composer.namePlaceholder}
              className={cn(
                "mt-2 h-11 w-full rounded-xl border border-input bg-background px-3",
                fieldErrors.author && "border-warning",
              )}
              {...getFieldErrorProps("course-comment-author-error", Boolean(fieldErrors.author))}
            />
            <FieldError id="course-comment-author-error" message={authorErrorMessage} />
          </label>
        )}
        <label className="block text-sm">
          {copy.personal.commentLabel}
          <textarea
            ref={commentRef}
            name="comment"
            maxLength={2000}
            onChange={() => clearFieldError("comment")}
            className={cn(
              "mt-2 min-h-28 w-full rounded-xl border border-input bg-background p-3",
              fieldErrors.comment && "border-warning",
            )}
            {...getFieldErrorProps("course-comment-text-error", Boolean(fieldErrors.comment))}
          />
          <FieldError id="course-comment-text-error" message={commentErrorMessage} />
        </label>
        <FormErrorAlert message={formErrorMessage} />
        <button
          disabled={mutation.isPending}
          type="submit"
          className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
        >
          {copy.personal.publishComment}
        </button>
      </form>
      {query.isError && <p role="alert">{copy.personal.error}</p>}
      {!query.isPending && !query.isError && comments.length === 0 && (
        <p className="py-4 text-sm text-muted-foreground">{copy.personal.emptyComments}</p>
      )}
      {comments.map((comment) => (
        <article key={comment.id} className="min-w-0 rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-xs">
              {getInitials(comment.author)}
            </span>
            <div className="min-w-0">
              <p className="break-words font-semibold">
                {comment.author === "Anónimo" ? copy.common.anonymous : comment.author}
              </p>
              <p className="text-xs text-muted-foreground">
                {new Intl.DateTimeFormat(language === "es" ? "es-ES" : "en-US", {
                  dateStyle: "medium",
                  timeZone: "UTC",
                }).format(new Date(comment.created_at))}
              </p>
            </div>
            {comment.is_example && (
              <span className="ml-auto text-xs text-primary">{copy.personal.example}</span>
            )}
          </div>
          <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">
            {comment.comment}
          </p>
        </article>
      ))}
      {query.hasNextPage && (
        <button
          disabled={query.isFetchingNextPage}
          onClick={() => void query.fetchNextPage()}
          type="button"
          className="rounded-xl border border-border px-4 py-2"
        >
          {copy.personal.more}
        </button>
      )}
    </section>
  );
}
