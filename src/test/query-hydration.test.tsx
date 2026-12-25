import type { ReactNode } from "react";
import { QueryClientProvider, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Course } from "@/lib/courses";

const {
  getCatalogMock,
  getCourseDataMock,
  getCourseCommentsMock,
  deleteOwnerCourseMock,
  navigateMock,
} = vi.hoisted(() => ({
  getCatalogMock: vi.fn(),
  getCourseDataMock: vi.fn(),
  getCourseCommentsMock: vi.fn(),
  deleteOwnerCourseMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("@/lib/catalog.functions", () => ({
  getCatalog: getCatalogMock,
  getCourseData: getCourseDataMock,
  getCourseComments: getCourseCommentsMock,
  saveOwnerCourse: vi.fn(),
  deleteOwnerCourse: deleteOwnerCourseMock,
  publishComment: vi.fn(),
}));

vi.mock("@tanstack/react-start", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-start")>();
  return {
    ...actual,
    useServerFn: <T,>(fn: T) => fn,
  };
});

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
    Link: ({ children, to, ...props }: { children: ReactNode; to: string; className?: string }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

import { CourseDetail } from "@/components/course-detail";
import { LanguageProvider } from "@/components/language-provider";
import { catalogOptions, commentsOptions, courseOptions } from "@/lib/catalog-queries";
import { CourseRateContext } from "@/lib/course-rate-context";
import { getRouter } from "@/router";

const sampleCourse: Course = {
  id: "react-basics-meta",
  title: "React Basics",
  platform: "Coursera",
  instructor: "Meta",
  category: "Programación",
  level: "Principiante",
  price: "Gratis",
  practical: true,
  duration: "26 horas",
  verdict: "Fundamentos de React.",
  rating: 4.5,
  reviewCount: 1,
  distribution: [],
  metrics: { content: 4.5, updated: 4.5, value: 4.5 },
  url: "https://example.com/react-basics",
  monogram: "RB",
  accent: "amber",
  isExample: false,
  ownerStatus: "Completado",
  ownerPros: "Buenos ejercicios.",
  ownerCons: "",
};

const sampleComment = {
  id: "comment-1",
  course_id: sampleCourse.id,
  author: "Ana",
  comment: "Muy buen curso para empezar.",
  is_example: false,
  created_at: "2026-01-10T00:00:00.000Z",
};

function CatalogConsumer() {
  const query = useInfiniteQuery(catalogOptions());
  const titles = query.data?.pages.flatMap((page) => page.courses.map((c) => c.title)) ?? [];
  return <div data-testid="catalog-titles">{titles.join(",")}</div>;
}

function CourseDetailConsumer({ courseId }: { courseId: string }) {
  const courseQuery = useQuery(courseOptions(courseId));
  const commentsQuery = useInfiniteQuery(commentsOptions(courseId));
  const comments =
    commentsQuery.data?.pages.flatMap((page) => page.comments.map((c) => c.comment)) ?? [];
  return (
    <div>
      <div data-testid="course-title">{courseQuery.data?.title ?? "missing"}</div>
      <div data-testid="course-comments">{comments.join(",")}</div>
    </div>
  );
}

describe("QueryClient SSR hydration freshness and mutation cleanup", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCatalogMock.mockResolvedValue({
      courses: [sampleCourse],
      nextOffset: null,
      total: 1,
    });
    getCourseDataMock.mockResolvedValue(sampleCourse);
    getCourseCommentsMock.mockResolvedValue({
      comments: [sampleComment],
      nextOffset: null,
      total: 1,
    });
    deleteOwnerCourseMock.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    cleanup();
  });

  it("reuses hydrated catalogOptions() data on client mount with zero immediate refetches", async () => {
    const ssrRouter = getRouter();
    const ssrQueryClient = ssrRouter.options.context.queryClient;

    await ssrQueryClient.ensureInfiniteQueryData(catalogOptions());
    expect(getCatalogMock).toHaveBeenCalledTimes(1);

    const dehydratedState = await ssrRouter.options.dehydrate!();

    const clientRouter = getRouter();
    const clientQueryClient = clientRouter.options.context.queryClient;
    expect(clientQueryClient).not.toBe(ssrQueryClient);
    expect(clientRouter.options.defaultPreloadStaleTime).toBe(0);

    clientRouter.options.hydrate!(dehydratedState);

    render(
      <QueryClientProvider client={clientQueryClient}>
        <CatalogConsumer />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("catalog-titles")).toHaveTextContent("React Basics");

    // Flush microtasks so any immediate mount refetch (which happens if staleTime === 0) would execute.
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(getCatalogMock).toHaveBeenCalledTimes(1);
    const cachedQuery = clientQueryClient.getQueryCache().find({ queryKey: ["catalog"] });
    expect(cachedQuery).toBeDefined();
    expect(cachedQuery?.isStale()).toBe(false);
  });

  it("reuses hydrated courseOptions() and commentsOptions() data with zero immediate refetches", async () => {
    const ssrRouter = getRouter();
    const ssrQueryClient = ssrRouter.options.context.queryClient;

    await Promise.all([
      ssrQueryClient.ensureQueryData(courseOptions(sampleCourse.id)),
      ssrQueryClient.ensureInfiniteQueryData(commentsOptions(sampleCourse.id)),
    ]);
    expect(getCourseDataMock).toHaveBeenCalledTimes(1);
    expect(getCourseCommentsMock).toHaveBeenCalledTimes(1);

    const dehydratedState = await ssrRouter.options.dehydrate!();

    const clientRouter = getRouter();
    const clientQueryClient = clientRouter.options.context.queryClient;
    clientRouter.options.hydrate!(dehydratedState);

    render(
      <QueryClientProvider client={clientQueryClient}>
        <CourseDetailConsumer courseId={sampleCourse.id} />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("course-title")).toHaveTextContent("React Basics");
    expect(screen.getByTestId("course-comments")).toHaveTextContent(sampleComment.comment);

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(getCourseDataMock).toHaveBeenCalledTimes(1);
    expect(getCourseCommentsMock).toHaveBeenCalledTimes(1);
  });

  it("removes cached course and comments entries when deleting a course so stale data is not reused", async () => {
    const router = getRouter();
    const queryClient = router.options.context.queryClient;

    await Promise.all([
      queryClient.ensureInfiniteQueryData(catalogOptions()),
      queryClient.ensureQueryData(courseOptions(sampleCourse.id)),
      queryClient.ensureInfiniteQueryData(commentsOptions(sampleCourse.id)),
    ]);

    expect(queryClient.getQueryData(["course", sampleCourse.id])).toEqual(sampleCourse);
    expect(queryClient.getQueryData(["comments", sampleCourse.id])).toBeDefined();

    getCatalogMock.mockResolvedValueOnce({ courses: [], nextOffset: null, total: 0 });
    getCourseDataMock.mockResolvedValueOnce(null);
    getCourseCommentsMock.mockResolvedValueOnce({ comments: [], nextOffset: null, total: 0 });

    const { unmount } = render(
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <CourseRateContext.Provider
            value={{
              courses: [sampleCourse],
              reviews: [],
              helpfulReviewIds: [],
              toggleHelpful: () => {},
              isAdmin: true,
              isSaving: false,
              hasMoreCourses: false,
              loadMoreCourses: () => {},
              isComposerOpen: false,
              composerCourseId: null,
              addReview: async () => ({ ok: true as const, courseId: sampleCourse.id }),
              openReviewComposer: () => {},
              closeReviewComposer: () => {},
            }}
          >
            <CourseDetail courseId={sampleCourse.id} />
          </CourseRateContext.Provider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    navigateMock.mockImplementation(() => {
      unmount();
    });

    // Open delete confirmation dialog
    fireEvent.click(screen.getByRole("button", { name: /borrar curso/i }));
    // Confirm deletion inside dialog
    const confirmButtons = screen.getAllByRole("button", { name: /borrar curso/i });
    const confirmButton = confirmButtons.at(-1);
    expect(confirmButton).toBeDefined();
    fireEvent.click(confirmButton!);

    await waitFor(() => {
      expect(deleteOwnerCourseMock).toHaveBeenCalledTimes(1);
      expect(deleteOwnerCourseMock.mock.calls[0]?.[0]).toEqual({
        data: { courseId: sampleCourse.id },
      });
      expect(navigateMock).toHaveBeenCalledWith({ to: "/" });
      expect(queryClient.getQueryState(["course", sampleCourse.id])).toBeUndefined();
      expect(queryClient.getQueryState(["comments", sampleCourse.id])).toBeUndefined();
    });

    // Navigating back within the staleTime window must fetch fresh data rather than returning deleted cache entries.
    const refetchedCourse = await queryClient.ensureQueryData(courseOptions(sampleCourse.id));
    const refetchedComments = await queryClient.ensureInfiniteQueryData(
      commentsOptions(sampleCourse.id),
    );
    expect(refetchedCourse).toBeNull();
    expect(refetchedComments.pages[0]?.comments).toEqual([]);
    expect(getCourseDataMock).toHaveBeenCalledTimes(2);
    expect(getCourseCommentsMock).toHaveBeenCalledTimes(2);
  });
});
