import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageSquareText, ThumbsUp, UserRound } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";
import { getCourseTitle } from "@/lib/translations";

export function ProfileDialog() {
  const [open, setOpen] = useState(false);
  const { reviews, courses } = useCourseRate();
  const { copy, language } = useLanguage();
  const ownReviews = reviews.filter((review) => review.isOwn);
  const helpfulTotal = ownReviews.reduce((total, review) => total + review.helpful, 0);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary"
          aria-label={copy.profile.open}
        >
          <UserRound className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">{copy.profile.trigger}</span>
        </button>
      </DialogTrigger>
      <DialogContent
        className="rounded-2xl border-border bg-card sm:max-w-md"
        closeLabel={copy.common.close}
      >
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{copy.profile.title}</DialogTitle>
          <DialogDescription>{copy.profile.description}</DialogDescription>
        </DialogHeader>

        <div className="mt-2 flex items-center gap-3 rounded-xl border border-border bg-background p-4">
          <div className="grid size-12 place-items-center rounded-full bg-primary/15 text-primary">
            <UserRound className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{copy.profile.guest}</p>
            <p className="text-xs text-muted-foreground">{copy.profile.local}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-muted p-4">
            <MessageSquareText className="size-4 text-primary" aria-hidden="true" />
            <p className="mt-3 font-display text-2xl font-semibold">{ownReviews.length}</p>
            <p className="text-xs text-muted-foreground">{copy.profile.publishedReviews}</p>
          </div>
          <div className="rounded-xl bg-muted p-4">
            <ThumbsUp className="size-4 text-primary" aria-hidden="true" />
            <p className="mt-3 font-display text-2xl font-semibold">{helpfulTotal}</p>
            <p className="text-xs text-muted-foreground">{copy.profile.helpfulVotes}</p>
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold">{copy.profile.yourReviews}</h3>
          {ownReviews.length === 0 ? (
            <p className="mt-3 rounded-xl border border-dashed border-border p-4 text-sm leading-6 text-muted-foreground">
              {copy.profile.empty}
            </p>
          ) : (
            <div className="mt-3 max-h-56 space-y-2 overflow-y-auto">
              {ownReviews.map((review) => {
                const course = courses.find((item) => item.id === review.courseId);
                if (!course) return null;
                return (
                  <Link
                    key={review.id}
                    to="/cursos/$courseId"
                    params={{ courseId: course.id }}
                    onClick={() => setOpen(false)}
                    className="block rounded-xl border border-border p-3 transition-colors hover:border-primary/40"
                  >
                    <p className="truncate text-sm font-medium">
                      {getCourseTitle(course, language)}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {review.rating}.0 {copy.common.stars} · {copy.statuses[review.status]}
                    </p>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
