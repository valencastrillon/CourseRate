import { createContext, useContext } from "react";

import type { Course, NewReviewInput, Review } from "@/lib/courses";
import type { SaveOwnerCourseResult } from "@/lib/form-errors";

export interface CourseRateContextValue {
  courses: Course[];
  isAdmin: boolean;
  isSaving: boolean;
  hasMoreCourses: boolean;
  loadMoreCourses: () => void;
  reviews: Review[];
  helpfulReviewIds: string[];
  isComposerOpen: boolean;
  composerCourseId: string | null;
  addReview: (input: NewReviewInput) => Promise<SaveOwnerCourseResult>;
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
