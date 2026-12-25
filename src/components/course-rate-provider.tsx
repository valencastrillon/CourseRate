import { useCallback, useState, type ReactNode } from "react";
import { useHydrated } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CourseRateContext } from "@/lib/course-rate-context";
import { getAdminStatus } from "@/lib/admin.functions";
import { saveOwnerCourse } from "@/lib/catalog.functions";
import type { NewReviewInput } from "@/lib/courses";
import type { SaveOwnerCourseResult } from "@/lib/form-errors";

export function CourseRateProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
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
  return (
    <CourseRateContext.Provider
      value={{
        reviews: [],
        helpfulReviewIds: [],
        toggleHelpful: () => {},
        isAdmin,
        isSaving: mutation.isPending,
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
