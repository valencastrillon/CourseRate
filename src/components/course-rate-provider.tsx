import { useCallback, useMemo, useState, type ReactNode } from "react";

import {
  getUpdatedDistribution,
  getUpdatedRating,
  INITIAL_COURSES,
  INITIAL_REVIEWS,
  RATING_LEVELS,
  slugifyCourseName,
  type Course,
  type NewReviewInput,
  type Review,
} from "@/lib/courses";
import { CourseRateContext } from "@/lib/course-rate-context";

export function CourseRateProvider({ children }: { children: ReactNode }) {
  const [courses, setCourses] = useState<Course[]>(() => INITIAL_COURSES);
  const [reviews, setReviews] = useState<Review[]>(() => INITIAL_REVIEWS);
  const [helpfulReviewIds, setHelpfulReviewIds] = useState<string[]>([]);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerCourseId, setComposerCourseId] = useState<string | null>(null);

  const addReview = useCallback(
    (input: NewReviewInput) => {
      const normalizedName = input.courseName.trim().toLowerCase();
      const existingCourse = courses.find(
        (course) => course.title.trim().toLowerCase() === normalizedName,
      );
      const uniquePart = `${Date.now()}-${Math.round(Math.random() * 1_000_000)}`;
      const courseId = existingCourse?.id ?? `${slugifyCourseName(input.courseName)}-${uniquePart}`;

      if (existingCourse) {
        setCourses((currentCourses) =>
          currentCourses.map((course) =>
            course.id === courseId
              ? {
                  ...course,
                  rating: getUpdatedRating(course.rating, course.reviewCount, input.rating),
                  reviewCount: course.reviewCount + 1,
                  distribution: getUpdatedDistribution(
                    course.distribution,
                    course.reviewCount,
                    input.rating,
                  ),
                }
              : course,
          ),
        );
      } else {
        const newCourse: Course = {
          id: courseId,
          title: input.courseName.trim(),
          platform: input.platform.trim(),
          instructor: input.instructor.trim() || "Instructor por confirmar",
          category: input.category,
          level: "Principiante",
          price: "De pago",
          practical: true,
          duration: "Duración por confirmar",
          verdict: input.comment.trim(),
          rating: input.rating,
          reviewCount: 1,
          distribution: RATING_LEVELS.map((stars) => ({
            stars,
            percentage: stars === input.rating ? 100 : 0,
          })),
          metrics: { content: input.rating, updated: input.rating, value: input.rating },
          url:
            input.courseUrl?.trim() ||
            `https://www.google.com/search?q=${encodeURIComponent(`${input.courseName} ${input.platform}`)}`,
          monogram: input.courseName.trim().slice(0, 2),
          accent: "violet",
        };
        setCourses((currentCourses) => [newCourse, ...currentCourses]);
      }

      const newReview: Review = {
        id: `review-${uniquePart}`,
        courseId,
        author: input.anonymous ? "Anónimo" : input.author?.trim() || "Miembro de CourseRate",
        date: "Ahora mismo",
        timestamp: Date.now(),
        rating: input.rating,
        status: input.status,
        pros: input.pros.trim(),
        cons: input.cons.trim(),
        comment: input.comment.trim(),
        helpful: 0,
        isOwn: true,
      };
      setReviews((currentReviews) => [newReview, ...currentReviews]);
      return courseId;
    },
    [courses],
  );

  const toggleHelpful = useCallback(
    (reviewId: string) => {
      const wasHelpful = helpfulReviewIds.includes(reviewId);
      setReviews((currentReviews) =>
        currentReviews.map((review) =>
          review.id === reviewId
            ? { ...review, helpful: Math.max(0, review.helpful + (wasHelpful ? -1 : 1)) }
            : review,
        ),
      );
      setHelpfulReviewIds((currentIds) =>
        wasHelpful ? currentIds.filter((id) => id !== reviewId) : [...currentIds, reviewId],
      );
    },
    [helpfulReviewIds],
  );

  const openReviewComposer = useCallback((courseId?: string) => {
    setComposerCourseId(courseId ?? null);
    setIsComposerOpen(true);
  }, []);

  const closeReviewComposer = useCallback(() => {
    setIsComposerOpen(false);
  }, []);

  const value = useMemo(
    () => ({
      courses,
      reviews,
      helpfulReviewIds,
      isComposerOpen,
      composerCourseId,
      addReview,
      toggleHelpful,
      openReviewComposer,
      closeReviewComposer,
    }),
    [
      courses,
      reviews,
      helpfulReviewIds,
      isComposerOpen,
      composerCourseId,
      addReview,
      toggleHelpful,
      openReviewComposer,
      closeReviewComposer,
    ],
  );

  return <CourseRateContext.Provider value={value}>{children}</CourseRateContext.Provider>;
}
