import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { LanguageProvider } from "@/components/language-provider";
import { CourseRateContext } from "@/lib/course-rate-context";
import { INITIAL_COURSES } from "@/lib/courses";

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useNavigate: () => vi.fn(),
  };
});

import { ReviewComposerSlot } from "@/routes/__root";

function renderSlot({
  isComposerOpen,
  composerCourseId = null,
}: {
  isComposerOpen: boolean;
  composerCourseId?: string | null;
}) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false, staleTime: Infinity },
    },
  });
  queryClient.setQueryData(["catalog"], {
    pages: [{ courses: INITIAL_COURSES, nextOffset: null, total: INITIAL_COURSES.length }],
    pageParams: [0],
  });
  if (composerCourseId) {
    const course = INITIAL_COURSES.find((item) => item.id === composerCourseId) ?? null;
    queryClient.setQueryData(["course", composerCourseId], course);
  }

  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <CourseRateContext.Provider
          value={{
            reviews: [],
            helpfulReviewIds: [],
            toggleHelpful: vi.fn(),
            isAdmin: isComposerOpen,
            isSaving: false,
            isComposerOpen,
            composerCourseId,
            addReview: vi.fn().mockResolvedValue({ ok: true, courseId: "react-basics-meta" }),
            openReviewComposer: vi.fn(),
            closeReviewComposer: vi.fn(),
          }}
        >
          <ReviewComposerSlot />
        </CourseRateContext.Provider>
      </LanguageProvider>
    </QueryClientProvider>,
  );
}

describe("Lazy ReviewComposer loading", () => {
  it("does not statically import ReviewComposer in __root.tsx or zod in index.tsx", () => {
    const rootSource = readFileSync(resolve(process.cwd(), "src/routes/__root.tsx"), "utf8");
    const indexSource = readFileSync(resolve(process.cwd(), "src/routes/index.tsx"), "utf8");
    const providerSource = readFileSync(
      resolve(process.cwd(), "src/components/course-rate-provider.tsx"),
      "utf8",
    );

    expect(rootSource).not.toMatch(/import\s+\{\s*ReviewComposer\s*\}\s+from/);
    expect(rootSource).toContain('import("@/components/review-composer")');
    expect(rootSource).toContain("fallback={null}");
    expect(indexSource).not.toMatch(/from\s+["']zod["']/);
    expect(providerSource).not.toContain('from "@/lib/personal-courses"');
  });

  it("renders nothing while isComposerOpen is false", () => {
    const { container } = renderSlot({ isComposerOpen: false });
    expect(container).toBeEmptyDOMElement();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("lazily loads and opens ReviewComposer with prefilled fields when isComposerOpen is true", async () => {
    const course = INITIAL_COURSES[0];
    if (!course) throw new Error("Expected at least one initial course");
    renderSlot({ isComposerOpen: true, composerCourseId: course.id });

    const dialog = await waitFor(() => screen.getByRole("dialog"));
    expect(dialog).toBeInTheDocument();
    expect(screen.getByDisplayValue(course.title)).toBeInTheDocument();
    expect(screen.getByDisplayValue(course.platform)).toBeInTheDocument();
    expect(screen.getByDisplayValue(course.instructor)).toBeInTheDocument();
  });
});
