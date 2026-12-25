import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CourseComments } from "@/components/course-comments";
import { ReviewComposer } from "@/components/review-composer";
import { CourseRateContext, type CourseRateContextValue } from "@/lib/course-rate-context";
import type { PublishCommentResult, SaveOwnerCourseResult } from "@/lib/form-errors";
import { LanguageContext } from "@/lib/language-context";
import { translations, type Language } from "@/lib/translations";

const publishCommentMock = vi.fn<(arg: { data: unknown }) => Promise<PublishCommentResult>>();
const navigateMock = vi.fn();

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
}));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => navigateMock,
}));

vi.mock("@/lib/catalog.functions", () => ({
  getCourseComments: vi.fn(async () => ({ comments: [], total: 0, nextOffset: null })),
  publishComment: (arg: { data: unknown }) => publishCommentMock(arg),
}));

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  publishCommentMock.mockReset();
  navigateMock.mockReset();
});

function TestHarness({
  initialLanguage = "es",
  courseRateOverrides = {},
  children,
}: {
  initialLanguage?: Language;
  courseRateOverrides?: Partial<CourseRateContextValue>;
  children: ReactNode;
}) {
  const [language, setLanguage] = useState<Language>(initialLanguage);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false },
          mutations: { retry: false },
        },
      }),
  );

  const courseRateValue: CourseRateContextValue = {
    courses: [],
    isAdmin: true,
    isSaving: false,
    hasMoreCourses: false,
    loadMoreCourses: vi.fn(),
    reviews: [],
    helpfulReviewIds: [],
    isComposerOpen: true,
    composerCourseId: null,
    addReview: vi.fn(async (): Promise<SaveOwnerCourseResult> => ({
      ok: true,
      courseId: "course-1",
    })),
    toggleHelpful: vi.fn(),
    openReviewComposer: vi.fn(),
    closeReviewComposer: vi.fn(),
    ...courseRateOverrides,
  };

  return (
    <QueryClientProvider client={queryClient}>
      <LanguageContext.Provider
        value={{
          language,
          copy: translations[language],
          setLanguage,
          toggleLanguage: () => setLanguage((prev) => (prev === "es" ? "en" : "es")),
        }}
      >
        <button type="button" onClick={() => setLanguage((prev) => (prev === "es" ? "en" : "es"))}>
          Toggle language
        </button>
        <CourseRateContext.Provider value={courseRateValue}>{children}</CourseRateContext.Provider>
      </LanguageContext.Provider>
    </QueryClientProvider>
  );
}

describe("CourseComments typed validation and localized inline errors", () => {
  it("blocks whitespace-only comments with aria-invalid, aria-describedby, and clears error on edit", () => {
    render(
      <TestHarness initialLanguage="en">
        <CourseComments courseId="course-1" />
      </TestHarness>,
    );

    const textarea = screen.getByLabelText(translations.en.personal.commentLabel);
    fireEvent.change(textarea, { target: { value: "     " } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.publishComment }));

    expect(publishCommentMock).not.toHaveBeenCalled();
    expect(textarea).toHaveAttribute("aria-invalid", "true");
    const errorId = textarea.getAttribute("aria-describedby");
    expect(errorId).toBeTruthy();

    const fieldError = document.getElementById(errorId!);
    expect(fieldError).toHaveTextContent(translations.en.validation.fields.comment_too_short);
    expect(screen.getByRole("alert")).toHaveTextContent(translations.en.validation.form.validation);

    // Switching language updates both field error and form summary immediately
    fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
    expect(fieldError).toHaveTextContent(translations.es.validation.fields.comment_too_short);
    expect(screen.getByRole("alert")).toHaveTextContent(translations.es.validation.form.validation);

    // Editing the failing field clears its error
    fireEvent.change(textarea, { target: { value: "Great course!" } });
    expect(textarea).not.toHaveAttribute("aria-invalid");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("displays localized English profanity guidance without echoing the blocked word", async () => {
    publishCommentMock.mockResolvedValueOnce({ ok: false, code: "profanity" });

    render(
      <TestHarness initialLanguage="en">
        <CourseComments courseId="course-1" />
      </TestHarness>,
    );

    const textarea = screen.getByLabelText(translations.en.personal.commentLabel);
    fireEvent.change(textarea, { target: { value: "This course is shit" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.publishComment }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        translations.en.validation.form.profanity,
      );
    });
    expect(screen.getByRole("alert").textContent).not.toMatch(/shit/i);
    // Preserves user input so they can edit it
    expect(textarea).toHaveValue("This course is shit");

    // Switching to Spanish updates the server error message
    fireEvent.click(screen.getByRole("button", { name: "Toggle language" }));
    expect(screen.getByRole("alert")).toHaveTextContent(translations.es.validation.form.profanity);
  });

  it("displays localized rate-limit guidance when comment quota is exceeded", async () => {
    publishCommentMock.mockResolvedValueOnce({ ok: false, code: "rate_limit" });

    render(
      <TestHarness initialLanguage="en">
        <CourseComments courseId="course-1" />
      </TestHarness>,
    );

    const textarea = screen.getByLabelText(translations.en.personal.commentLabel);
    fireEvent.change(textarea, { target: { value: "Very helpful course!" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.publishComment }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        translations.en.validation.form.rate_limit,
      );
    });
  });

  it("falls back to localized generic error on unexpected network failure without clearing input", async () => {
    publishCommentMock.mockRejectedValueOnce(new Error("Network offline"));

    render(
      <TestHarness initialLanguage="en">
        <CourseComments courseId="course-1" />
      </TestHarness>,
    );

    const textarea = screen.getByLabelText(translations.en.personal.commentLabel);
    fireEvent.change(textarea, { target: { value: "Still preserved text" } });
    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.publishComment }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(translations.en.personal.error);
    });
    expect(textarea).toHaveValue("Still preserved text");
  });
});

describe("ReviewComposer typed validation and localized inline errors", () => {
  it("flags whitespace-only verdict and non-http(s) URL with inline suggestions and blocks submission", () => {
    const addReviewMock = vi.fn();

    render(
      <TestHarness initialLanguage="en" courseRateOverrides={{ addReview: addReviewMock }}>
        <ReviewComposer />
      </TestHarness>,
    );

    const nameInput = screen.getByLabelText(/Course name/i);
    const platformInput = screen.getByLabelText(/Platform/i);
    const urlInput = screen.getByLabelText(/Course link/i);
    const commentTextarea = screen.getByLabelText(/General comment/i);

    fireEvent.change(nameInput, { target: { value: "React Testing" } });
    fireEvent.change(platformInput, { target: { value: "Udemy" } });
    fireEvent.change(urlInput, { target: { value: "ftp://example.com/react" } });
    fireEvent.click(screen.getByRole("button", { name: "Rate with 4 stars" }));
    fireEvent.change(commentTextarea, { target: { value: "                         " } });

    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.save }));

    expect(addReviewMock).not.toHaveBeenCalled();

    expect(urlInput).toHaveAttribute("aria-invalid", "true");
    const urlError = document.getElementById(urlInput.getAttribute("aria-describedby")!);
    expect(urlError).toHaveTextContent(/http:\/\/.*https:\/\//i);

    expect(commentTextarea).toHaveAttribute("aria-invalid", "true");
    const commentError = document.getElementById(commentTextarea.getAttribute("aria-describedby")!);
    expect(commentError).toHaveTextContent(translations.en.validation.fields.verdict_too_short);

    // Only one role="alert" summary container
    const alerts = screen.getAllByRole("alert");
    expect(alerts).toHaveLength(1);
    expect(alerts[0]).toHaveTextContent(translations.en.validation.form.validation);

    // Editing URL clears its field error
    fireEvent.change(urlInput, { target: { value: "https://example.com/react" } });
    expect(urlInput).not.toHaveAttribute("aria-invalid");

    // Switching language updates remaining errors
    fireEvent.click(screen.getByRole("button", { name: "Toggle language", hidden: true }));
    expect(commentError).toHaveTextContent(translations.es.validation.fields.verdict_too_short);
    expect(screen.getByRole("alert")).toHaveTextContent(translations.es.validation.form.validation);
  });

  it("displays server-side typed errors and preserves user input on network failure", async () => {
    const addReviewMock = vi
      .fn<() => Promise<SaveOwnerCourseResult>>()
      .mockResolvedValueOnce({
        ok: false,
        code: "unauthorized",
      })
      .mockRejectedValueOnce(new Error("Connection reset"));
    const closeReviewComposer = vi.fn();

    render(
      <TestHarness
        initialLanguage="en"
        courseRateOverrides={{ addReview: addReviewMock, closeReviewComposer }}
      >
        <ReviewComposer />
      </TestHarness>,
    );

    const nameInput = screen.getByLabelText(/Course name/i);
    const platformInput = screen.getByLabelText(/Platform/i);
    const commentTextarea = screen.getByLabelText(/General comment/i);

    fireEvent.change(nameInput, { target: { value: "TypeScript Deep Dive" } });
    fireEvent.change(platformInput, { target: { value: "Frontend Masters" } });
    fireEvent.click(screen.getByRole("button", { name: "Rate with 5 stars" }));
    fireEvent.change(commentTextarea, {
      target: { value: "A very thorough course with clear examples and strong exercises." },
    });

    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.save }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        translations.en.validation.form.unauthorized,
      );
    });
    expect(closeReviewComposer).not.toHaveBeenCalled();

    // Retry and hit unexpected network error
    fireEvent.click(screen.getByRole("button", { name: translations.en.personal.save }));
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(translations.en.personal.error);
    });
    expect(closeReviewComposer).not.toHaveBeenCalled();
    expect(commentTextarea).toHaveValue(
      "A very thorough course with clear examples and strong exercises.",
    );
  });
});
