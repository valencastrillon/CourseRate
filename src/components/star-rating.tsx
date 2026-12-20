import { Star } from "lucide-react";

import { useLanguage } from "@/lib/language-context";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  value: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const sizeClasses = {
  sm: "size-3.5",
  md: "size-4.5",
  lg: "size-6",
};

export function StarRating({ value, size = "md", className }: StarRatingProps) {
  const { copy } = useLanguage();
  const percentage = Math.max(0, Math.min(100, (value / 5) * 100));

  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      role="img"
      aria-label={copy.common.ratingLabel.replace("{value}", value.toFixed(1))}
    >
      <span className="flex text-muted-foreground/25" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star key={star} className={cn(sizeClasses[size], "shrink-0")} strokeWidth={1.8} />
        ))}
      </span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden text-warning"
        style={{ width: `${percentage}%` }}
        aria-hidden="true"
      >
        <span className="flex w-max">
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(sizeClasses[size], "shrink-0")}
              fill="currentColor"
              strokeWidth={1.8}
            />
          ))}
        </span>
      </span>
    </span>
  );
}
