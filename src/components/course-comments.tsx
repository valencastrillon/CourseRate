import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { commentsOptions } from "@/lib/catalog-queries";
import { publishComment } from "@/lib/catalog.functions";
import { isCommentRateLimitError } from "@/lib/personal-course-rules";
import { useLanguage } from "@/lib/language-context";
import { getInitials } from "@/lib/courses";
import { toast } from "sonner";

export function CourseComments({ courseId }: { courseId: string }) {
  const { copy, language } = useLanguage();
  const queryClient = useQueryClient();
  const query = useInfiniteQuery(commentsOptions(courseId));
  const comments = query.data?.pages.flatMap((page) => page.comments) ?? [];
  const [anonymous, setAnonymous] = useState(false);
  const [error, setError] = useState("");
  const publish = useServerFn(publishComment);
  const mutation = useMutation({
    mutationFn: publish,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["comments", courseId] });
      toast.success(copy.personal.commentPublished);
    },
    onError: (err) =>
      setError(
        isCommentRateLimitError(err) ? copy.personal.commentRateLimited : copy.personal.error,
      ),
  });
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    try {
      await mutation.mutateAsync({
        data: {
          courseId,
          anonymous,
          author: String(data.get("author") ?? ""),
          comment: String(data.get("comment") ?? ""),
        },
      });
      form.reset();
      setAnonymous(false);
    } catch {
      /* The mutation displays the error. */
    }
  }
  return (
    <section aria-labelledby="course-comments-heading" className="space-y-5">
      <h2 id="course-comments-heading" className="font-display text-2xl font-bold">
        {copy.personal.comments}{" "}
        <span className="text-base text-muted-foreground">
          ({query.data?.pages[0]?.total ?? 0})
        </span>
      </h2>
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-border bg-card p-5">
        <h3 className="font-semibold">{copy.personal.commentTitle}</h3>
        <p className="text-sm leading-6 text-muted-foreground">
          {copy.personal.commentDescription}
        </p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={anonymous}
            onChange={(event) => setAnonymous(event.target.checked)}
            className="size-6 shrink-0"
          />
          {copy.composer.anonymous}
        </label>
        {!anonymous && (
          <label className="block text-sm">
            {copy.composer.yourName} {copy.composer.optional}
            <input
              name="author"
              maxLength={80}
              placeholder={copy.composer.namePlaceholder}
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3"
            />
          </label>
        )}
        <label className="block text-sm">
          {copy.personal.commentLabel}
          <textarea
            required
            name="comment"
            minLength={3}
            maxLength={2000}
            className="mt-2 min-h-28 w-full rounded-xl border border-input bg-background p-3"
          />
        </label>
        <button
          disabled={mutation.isPending}
          type="submit"
          className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
        >
          {copy.personal.publishComment}
        </button>
        {error && (
          <p role="alert" className="text-sm text-warning">
            {error}
          </p>
        )}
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
