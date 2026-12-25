import { cn } from "@/lib/utils";

export function FieldError({
  id,
  message,
  className,
}: {
  id: string;
  message?: string | null;
  className?: string;
}) {
  if (!message) return null;
  return (
    <p id={id} className={cn("mt-1.5 text-xs font-medium text-warning", className)}>
      {message}
    </p>
  );
}

export function FormErrorAlert({
  message,
  className,
}: {
  message?: string | null;
  className?: string;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        "rounded-xl border border-warning/40 bg-warning/10 px-3.5 py-2.5 text-sm font-medium text-warning",
        className,
      )}
    >
      {message}
    </div>
  );
}
