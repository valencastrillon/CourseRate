import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { signInAdmin, signOutAdmin } from "@/lib/admin.functions";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";

export function ProfileDialog() {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const { isAdmin } = useCourseRate();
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
      setOpen(false);
      setError("");
    },
    onError: () => setError(copy.personal.loginError),
  });
  const logout = useMutation({
    mutationFn: signOut,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["admin-session"] });
      setOpen(false);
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-card px-3 text-sm font-medium"
          aria-label={copy.personal.access}
        >
          <ShieldCheck className="size-4" />
          <span className="hidden sm:inline">{copy.personal.admin}</span>
        </button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl bg-card sm:max-w-md" closeLabel={copy.common.close}>
        <DialogHeader className="pr-10">
          <DialogTitle>{copy.personal.access}</DialogTitle>
          <DialogDescription>{copy.personal.loginDescription}</DialogDescription>
        </DialogHeader>
        {isAdmin ? (
          <button
            type="button"
            disabled={logout.isPending}
            onClick={() => logout.mutate({})}
            className="rounded-xl border border-border px-4 py-3"
          >
            {copy.personal.signOut}
          </button>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <label className="block text-sm">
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
              className="h-11 w-full rounded-xl bg-primary font-semibold text-primary-foreground"
            >
              {copy.personal.signIn}
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="text-sm text-warning">
            {error}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
