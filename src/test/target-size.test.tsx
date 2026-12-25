import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CourseComments } from "@/components/course-comments";
import { ProfileDialog } from "@/components/profile-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CourseRateContext, type CourseRateContextValue } from "@/lib/course-rate-context";
import { LanguageContext } from "@/lib/language-context";
import { translations, type Language } from "@/lib/translations";

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
}));

vi.mock("@/lib/catalog.functions", () => ({
  getCatalog: vi.fn(),
  getCourseComments: vi.fn(async () => ({ comments: [], total: 0, nextOffset: null })),
  getCourseData: vi.fn(),
  publishComment: vi.fn(async () => ({ ok: true as const })),
  deleteOwnerCourse: vi.fn(),
}));

vi.mock("@/lib/admin.functions", () => ({
  signInAdmin: vi.fn(async () => ({ ok: true })),
  signOutAdmin: vi.fn(async () => ({ ok: true })),
}));

afterEach(() => {
  cleanup();
});

function renderWithProviders(ui: React.ReactElement, language: Language = "es") {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const courseRateValue: CourseRateContextValue = {
    courses: [],
    isAdmin: false,
    isSaving: false,
    hasMoreCourses: false,
    loadMoreCourses: vi.fn(),
    reviews: [],
    helpfulReviewIds: [],
    isComposerOpen: false,
    composerCourseId: null,
    addReview: vi.fn(async () => ({ ok: true as const, courseId: "course-1" })),
    toggleHelpful: vi.fn(),
    openReviewComposer: vi.fn(),
    closeReviewComposer: vi.fn(),
  };

  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageContext.Provider
        value={{
          language,
          copy: translations[language],
          setLanguage: vi.fn(),
          toggleLanguage: vi.fn(),
        }}
      >
        <CourseRateContext.Provider value={courseRateValue}>{ui}</CourseRateContext.Provider>
      </LanguageContext.Provider>
    </QueryClientProvider>,
  );
}

describe("DialogContent target size and accessibility", () => {
  it("renders a 44x44px close button target with aria-hidden on the decorative icon", () => {
    render(
      <Dialog open>
        <DialogContent closeLabel="Close">
          <DialogHeader className="pr-10">
            <DialogTitle>Test dialog</DialogTitle>
            <DialogDescription>Dialog body</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    const closeButton = screen.getByRole("button", { name: "Close" });
    expect(closeButton).toHaveClass(
      "right-2",
      "top-2",
      "inline-flex",
      "min-h-11",
      "min-w-11",
      "items-center",
      "justify-center",
      "focus:ring-2",
    );

    const icon = closeButton.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
  });

  it("preserves default Spanish closeLabel and dismisses on Escape", () => {
    const onOpenChange = vi.fn();
    render(
      <Dialog open onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader className="pr-10">
            <DialogTitle>Diálogo de prueba</DialogTitle>
            <DialogDescription>Contenido</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );

    expect(screen.getByRole("button", { name: "Cerrar" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("gives ProfileDialog header right padding clearance for the enlarged close button", () => {
    renderWithProviders(<ProfileDialog />, "en");

    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.access }));

    const title = screen.getByText(translations.en.personal.access);
    expect(title.parentElement).toHaveClass("pr-10");
    expect(screen.getByRole("button", { name: translations.en.common.close })).toHaveClass(
      "min-h-11",
      "min-w-11",
    );
  });
});

describe("CourseComments anonymous checkbox target size", () => {
  it("renders a sized checkbox and 44px-tall label that toggles cleanly", () => {
    renderWithProviders(<CourseComments courseId="react-basics-meta" />, "es");

    const checkbox = screen.getByRole("checkbox", { name: translations.es.composer.anonymous });
    expect(checkbox).toHaveClass("size-6", "shrink-0");
    expect(checkbox).not.toBeChecked();

    const label = checkbox.closest("label");
    expect(label).not.toBeNull();
    expect(label).toHaveClass("min-h-11", "cursor-pointer");

    expect(
      screen.getByPlaceholderText(translations.es.composer.namePlaceholder),
    ).toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(
      screen.queryByPlaceholderText(translations.es.composer.namePlaceholder),
    ).not.toBeInTheDocument();

    fireEvent.click(checkbox);
    expect(checkbox).not.toBeChecked();
    expect(
      screen.getByPlaceholderText(translations.es.composer.namePlaceholder),
    ).toBeInTheDocument();
  });
});
