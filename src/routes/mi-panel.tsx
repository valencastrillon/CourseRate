import { useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";

import { signInAdmin, signOutAdmin } from "@/lib/admin.functions";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";

export const Route = createFileRoute("/mi-panel")({
  component: AdminPanelPage,
});

function AdminPanelPage() {
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { isAdmin, openReviewComposer } = useCourseRate();
  const { copy } = useLanguage();
  const queryClient = useQueryClient();
  const signIn = useServerFn(signInAdmin);
  const signOut = useServerFn(signOutAdmin);

  const login = useMutation({
    mutationFn: signIn,
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(
          result.reason === "attempts"
            ? copy.personal.attempts
            : result.reason === "setup"
              ? copy.personal.setup
              : copy.personal.loginError,
        );
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["admin-session"] });
      setError("");
      await navigate({ to: "/" });
    },
    onError: () => setError(copy.personal.loginError),
  });

  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-session"] });
      setError("");
    },
    onError: () => setError(copy.personal.loginError),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    login.mutate({
      data: { password: String(new FormData(event.currentTarget).get("password") ?? "") },
    });
  }

  return (
    <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-foreground">
              {copy.personal.access}
            </h1>
            <p className="text-sm text-muted-foreground">{copy.personal.loginDescription}</p>
          </div>
        </div>

        {isAdmin ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                openReviewComposer();
                navigate({ to: "/" });
              }}
              className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              {copy.personal.add}
            </button>
            <button
              type="button"
              disabled={logout.isPending}
              onClick={() => logout.mutate({})}
              className="h-11 w-full rounded-xl border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              {copy.personal.signOut}
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm text-foreground">
              {copy.personal.password}
              <input
                name="password"
                type="password"
                required
                maxLength={256}
                autoComplete="current-password"
                className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3 outline-hidden focus:ring-2 focus:ring-primary"
              />
            </label>
            <button
              disabled={login.isPending}
              type="submit"
              className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
            >
              {copy.personal.signIn}
            </button>
          </form>
        )}

        {error && (
          <p role="alert" className="mt-4 text-sm text-warning">
            {error}
          </p>
        )}
      </div>
    </section>
  );
}
