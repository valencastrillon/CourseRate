import { Component, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Course } from "@/lib/courses";

const {
  getCatalogMock,
  getCourseDataMock,
  getCourseCommentsMock,
  saveOwnerCourseMock,
  deleteOwnerCourseMock,
  getAdminStatusMock,
  navigateMock,
} = vi.hoisted(() => ({
  getCatalogMock: vi.fn(),
  getCourseDataMock: vi.fn(),
  getCourseCommentsMock: vi.fn(),
  saveOwnerCourseMock: vi.fn(),
  deleteOwnerCourseMock: vi.fn(),
  getAdminStatusMock: vi.fn(),
  navigateMock: vi.fn(),
}));

vi.mock("@/lib/catalog.functions", () => ({
  getCatalog: getCatalogMock,
  getCourseData: getCourseDataMock,
  getCourseComments: getCourseCommentsMock,
  saveOwnerCourse: saveOwnerCourseMock,
  deleteOwnerCourse: deleteOwnerCourseMock,
  publishComment: vi.fn(),
}));

vi.mock("@/lib/admin.functions", () => ({
  getAdminStatus: getAdminStatusMock,
  signInAdmin: vi.fn(),
  signOutAdmin: vi.fn(),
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
    useHydrated: () => true,
    useNavigate: () => navigateMock,
    Link: ({ children, to, ...props }: { children: ReactNode; to: string; className?: string }) => (
      <a href={to} {...props}>
        {children}
      </a>
    ),
  };
});

import { CourseDetail } from "@/components/course-detail";
import { CourseRateProvider } from "@/components/course-rate-provider";
import { HomePage } from "@/components/home-page";
import { LanguageProvider } from "@/components/language-provider";
import { ReviewComposer } from "@/components/review-composer";
import { translations } from "@/lib/translations";
import { getRouter } from "@/router";

const primaryCourse: Course = {
  id: "react-basics-meta",
  title: "React Basics",
  platform: "Coursera",
  instructor: "Meta",
  category: "Programación",
  level: "Principiante",
  price: "Gratis",
  practical: true,
  duration: "26 horas",
  verdict: "Excelente curso para aprender los fundamentos de React.",
  rating: 4.5,
  reviewCount: 1,
  distribution: [],
  metrics: { content: 4.5, updated: 4.5, value: 4.5 },
  url: "https://example.com/react-basics",
  monogram: "RB",
  accent: "amber",
  isExample: false,
  ownerStatus: "Completado",
  ownerPros: "Ejercicios prácticos claros.",
  ownerCons: "Podría cubrir hooks avanzados.",
};

const secondCourse: Course = {
  ...primaryCourse,
  id: "typescript-deep-dive",
  title: "TypeScript Deep Dive",
  platform: "Frontend Masters",
  instructor: "Mike North",
  monogram: "TS",
  verdict: "Cobertura profunda del sistema de tipos.",
};

const sampleComment = {
  id: "comment-1",
  course_id: primaryCourse.id,
  author: "Ana",
  comment: "Muy buen curso para empezar.",
  is_example: false,
  created_at: "2026-01-10T00:00:00.000Z",
};

class TestErrorBoundary extends Component<
  { children: ReactNode; fallback: (error: Error) => ReactNode },
  { error: Error | null }
> {
  override state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  override render() {
    if (this.state.error) return this.props.fallback(this.state.error);
    return this.props.children;
  }
}

function createRouterAt(path: string) {
  const router = getRouter();
  router.update({
    context: router.options.context,
    history: createMemoryHistory({ initialEntries: [path] }),
  });
  return router;
}

describe("Scoped catalog prefetch and query hooks", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    getCatalogMock.mockResolvedValue({
      courses: [primaryCourse, secondCourse],
      nextOffset: null,
    });
    getCourseDataMock.mockResolvedValue(primaryCourse);
    getCourseCommentsMock.mockResolvedValue({
      comments: [sampleComment],
      nextOffset: null,
      total: 1,
    });
    getAdminStatusMock.mockResolvedValue({ isAdmin: false });
    saveOwnerCourseMock.mockResolvedValue(primaryCourse.id);
    deleteOwnerCourseMock.mockResolvedValue({ ok: true });
  });

  afterEach(() => {
    cleanup();
  });

  it("does not prefetch or dehydrate catalogOptions() when loading /cursos/$courseId", async () => {
    const ssrRouter = createRouterAt(`/cursos/${primaryCourse.id}`);

    await ssrRouter.load();

    expect(getCourseDataMock).toHaveBeenCalledTimes(1);
    expect(getCourseDataMock).toHaveBeenCalledWith({ data: { courseId: primaryCourse.id } });
    expect(getCourseCommentsMock).toHaveBeenCalledTimes(1);
    expect(getCourseCommentsMock).toHaveBeenCalledWith({
      data: { courseId: primaryCourse.id, offset: 0 },
    });
    expect(getCatalogMock).not.toHaveBeenCalled();

    const dehydrated = await ssrRouter.options.dehydrate!();
    const parsed = JSON.parse(dehydrated.queryState) as {
      queries: Array<{ queryKey: unknown[] }>;
    };
    const queryKeys = parsed.queries.map((q) => q.queryKey);

    expect(queryKeys).toContainEqual(["course", primaryCourse.id]);
    expect(queryKeys).toContainEqual(["comments", primaryCourse.id]);
    expect(queryKeys).not.toContainEqual(["catalog"]);
  });

  it("hydrates and renders /cursos/$courseId without triggering any catalog fetch", async () => {
    const ssrRouter = createRouterAt(`/cursos/${primaryCourse.id}`);
    await ssrRouter.load();
    const dehydrated = await ssrRouter.options.dehydrate!();

    const clientRouter = getRouter();
    clientRouter.options.hydrate!(dehydrated);
    const clientQueryClient = clientRouter.options.context.queryClient;

    render(
      <QueryClientProvider client={clientQueryClient}>
        <LanguageProvider>
          <CourseRateProvider>
            <CourseDetail courseId={primaryCourse.id} />
            <ReviewComposer />
          </CourseRateProvider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("heading", { name: "React Basics" })).toBeInTheDocument();
    expect(screen.getByText(sampleComment.comment)).toBeInTheDocument();

    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(getCatalogMock).not.toHaveBeenCalled();
    expect(getCourseDataMock).toHaveBeenCalledTimes(1);
    expect(getCourseCommentsMock).toHaveBeenCalledTimes(1);
  });

  it("renders the not-found view in CourseDetail when courseOptions resolves to null", async () => {
    getCourseDataMock.mockResolvedValueOnce(null);
    const router = createRouterAt("/cursos/missing-course");
    await router.load();

    render(
      <QueryClientProvider client={router.options.context.queryClient}>
        <LanguageProvider>
          <CourseRateProvider>
            <CourseDetail courseId="missing-course" />
          </CourseRateProvider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    expect(
      screen.getByRole("heading", { name: translations.es.course.notFound }),
    ).toBeInTheDocument();
    expect(getCatalogMock).not.toHaveBeenCalled();
  });

  it("pre-fills ReviewComposer from courseOptions and loads catalog suggestions lazily on open", async () => {
    getAdminStatusMock.mockResolvedValue({ isAdmin: true });
    const router = createRouterAt(`/cursos/${primaryCourse.id}`);
    await router.load();

    render(
      <QueryClientProvider client={router.options.context.queryClient}>
        <LanguageProvider>
          <CourseRateProvider>
            <CourseDetail courseId={primaryCourse.id} />
            <ReviewComposer />
          </CourseRateProvider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    const editButton = await screen.findByRole("button", { name: translations.es.personal.edit });
    expect(getCatalogMock).not.toHaveBeenCalled();

    fireEvent.click(editButton);

    await waitFor(() => {
      expect(screen.getByDisplayValue("React Basics")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Coursera")).toBeInTheDocument();
      expect(screen.getByDisplayValue("Meta")).toBeInTheDocument();
      expect(getCatalogMock).toHaveBeenCalledTimes(1);
    });

    await waitFor(() => {
      const datalist = document.getElementById("course-suggestions");
      expect(datalist).not.toBeNull();
      const optionValues = Array.from(datalist!.querySelectorAll("option")).map((option) =>
        option.getAttribute("value"),
      );
      expect(optionValues).toContain("React Basics");
      expect(optionValues).toContain("TypeScript Deep Dive");
    });
  });

  it("prefetches catalogOptions() on / and supports load-more pagination in HomePage", async () => {
    getCatalogMock
      .mockResolvedValueOnce({ courses: [primaryCourse], nextOffset: 1 })
      .mockResolvedValueOnce({ courses: [secondCourse], nextOffset: null });

    const ssrRouter = createRouterAt("/");
    await ssrRouter.load();

    expect(getCatalogMock).toHaveBeenCalledTimes(1);
    expect(getCatalogMock).toHaveBeenCalledWith({ data: { offset: 0 } });

    const dehydrated = await ssrRouter.options.dehydrate!();
    const parsed = JSON.parse(dehydrated.queryState) as {
      queries: Array<{ queryKey: unknown[] }>;
    };
    expect(parsed.queries.map((q) => q.queryKey)).toContainEqual(["catalog"]);

    const clientRouter = getRouter();
    clientRouter.options.hydrate!(dehydrated);

    render(
      <QueryClientProvider client={clientRouter.options.context.queryClient}>
        <LanguageProvider>
          <CourseRateProvider>
            <HomePage query="" category="Todas" minRating={0} />
          </CourseRateProvider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByText("React Basics")).toBeInTheDocument();
    expect(screen.queryByText("TypeScript Deep Dive")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: translations.es.personal.more }));

    await waitFor(() => {
      expect(getCatalogMock).toHaveBeenCalledTimes(2);
      expect(getCatalogMock).toHaveBeenNthCalledWith(2, { data: { offset: 1 } });
      expect(screen.getByText("TypeScript Deep Dive")).toBeInTheDocument();
    });
  });

  it("surfaces catalog query errors from HomePage to the error boundary", async () => {
    const consoleErrorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    getCatalogMock.mockRejectedValueOnce(new Error("Catalog unavailable"));

    const router = getRouter();
    const queryClient = router.options.context.queryClient;
    queryClient.setDefaultOptions({ queries: { retry: false } });

    render(
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <CourseRateProvider>
            <TestErrorBoundary fallback={(error) => <div role="alert">{error.message}</div>}>
              <HomePage query="" category="Todas" minRating={0} />
            </TestErrorBoundary>
          </CourseRateProvider>
        </LanguageProvider>
      </QueryClientProvider>,
    );

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent("Catalog unavailable");
    });

    consoleErrorSpy.mockRestore();
  });
});
