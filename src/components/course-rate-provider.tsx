import { useCallback, useState, type ReactNode } from "react";
import { useHydrated, useParams } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CourseRateContext } from "@/lib/course-rate-context";
import { catalogOptions, courseOptions } from "@/lib/catalog-queries";
import { getAdminStatus } from "@/lib/admin.functions";
import { saveOwnerCourse } from "@/lib/catalog.functions";
import type { NewReviewInput } from "@/lib/courses";
import type { SaveOwnerCourseResult } from "@/lib/form-errors";

export function CourseRateProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const catalog = useInfiniteQuery(catalogOptions());
  const params = useParams({ strict: false });
  const courseId = "courseId" in params ? params.courseId : "";
  const detail = useQuery({ ...courseOptions(courseId ?? ""), enabled: Boolean(courseId) });
  const courses = catalog.data?.pages.flatMap((page) => page.courses) ?? [];
  if (detail.data && !courses.some((course) => course.id === detail.data?.id))
    courses.push(detail.data);
  const hydrated = useHydrated();
  const statusFn = useServerFn(getAdminStatus);
  const status = useQuery({
    queryKey: ["admin-session"],
    queryFn: () => statusFn(),
    enabled: hydrated,
    staleTime: 0,
  });
  const isAdmin = status.data?.isAdmin ?? false;
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [composerCourseId, setComposerCourseId] = useState<string | null>(null);
  const save = useServerFn(saveOwnerCourse);
  const mutation = useMutation({
    mutationFn: save,
    onSuccess: async (result) => {
      if (!result.ok) return;
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["catalog"] }),
        queryClient.invalidateQueries({ queryKey: ["course"] }),
      ]);
    },
  });
  const addReview = async (input: NewReviewInput): Promise<SaveOwnerCourseResult> => {
    if (!isAdmin) {
      return { ok: false, code: "unauthorized" };
    }
    return mutation.mutateAsync({ data: input });
  };
  const openReviewComposer = useCallback(
    (courseId?: string) => {
      if (!isAdmin) return;
      setComposerCourseId(courseId ?? null);
      setIsComposerOpen(true);
    },
    [isAdmin],
  );
  if (catalog.isError) throw catalog.error;
  return (
    <CourseRateContext.Provider
      value={{
        courses,
        reviews: [],
        helpfulReviewIds: [],
        toggleHelpful: () => {},
        isAdmin,
        isSaving: mutation.isPending,
        hasMoreCourses: catalog.hasNextPage,
        loadMoreCourses: () => {
          void catalog.fetchNextPage();
        },
        isComposerOpen: isComposerOpen && isAdmin,
        composerCourseId,
        addReview,
        openReviewComposer,
        closeReviewComposer: () => setIsComposerOpen(false),
      }}
    >
      {children}
    </CourseRateContext.Provider>
  );
}
