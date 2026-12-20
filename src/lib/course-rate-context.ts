import { createContext, useContext } from "react";

import type { Course, NewReviewInput, Review } from "@/lib/courses";

export interface CourseRateContextValue {
  courses: Course[];
  reviews: Review[];
  helpfulReviewIds: string[];
  isComposerOpen: boolean;
  composerCourseId: string | null;
  addReview: (input: NewReviewInput) => string;
  toggleHelpful: (reviewId: string) => void;
  openReviewComposer: (courseId?: string) => void;
  closeReviewComposer: () => void;
}

export const CourseRateContext = createContext<CourseRateContextValue | null>(null);

export function useCourseRate() {
  const context = useContext(CourseRateContext);
  if (!context) {
    throw new Error("useCourseRate debe usarse dentro de CourseRateProvider");
  }
  return context;
}
