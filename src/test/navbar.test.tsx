import type { AnchorHTMLAttributes, ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Navbar } from "@/components/navbar";
import { CourseRateContext, type CourseRateContextValue } from "@/lib/course-rate-context";
import { LanguageContext } from "@/lib/language-context";
import { translations, type Language } from "@/lib/translations";

const navigateMock = vi.fn();
let currentSearch: Record<string, unknown> = {};

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    to,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string; children: ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useNavigate: () => navigateMock,
  useSearch: () => currentSearch,
}));

vi.mock("@tanstack/react-start", () => ({
  useServerFn: (fn: unknown) => fn,
}));

vi.mock("@/lib/admin.functions", () => ({
  signInAdmin: vi.fn(async () => ({ ok: true })),
  signOutAdmin: vi.fn(async () => ({ ok: true })),
}));

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const CSS_ORDER_CLASS_PATTERN = /(?:^|\s)(?:[a-z0-9-[\]]+:)*order-(?:\d+|first|last|none)(?=\s|$)/;

function renderNavbar(options: { isAdmin?: boolean; language?: Language } = {}) {
  const { isAdmin = false, language = "es" } = options;
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });
  const openReviewComposer = vi.fn();
  const toggleLanguage = vi.fn();
  const courseRateValue: CourseRateContextValue = {
    courses: [],
    isAdmin,
    isSaving: false,
    hasMoreCourses: false,
    loadMoreCourses: vi.fn(),
    reviews: [],
    helpfulReviewIds: [],
    isComposerOpen: false,
    composerCourseId: null,
    addReview: vi.fn(async () => ({ ok: true as const, courseId: "course-1" })),
    toggleHelpful: vi.fn(),
    openReviewComposer,
    closeReviewComposer: vi.fn(),
  };

  const result = render(
    <QueryClientProvider client={queryClient}>
      <LanguageContext.Provider
        value={{
          language,
          copy: translations[language],
          setLanguage: vi.fn(),
          toggleLanguage,
        }}
      >
        <CourseRateContext.Provider value={courseRateValue}>
          <Navbar />
        </CourseRateContext.Provider>
      </LanguageContext.Provider>
    </QueryClientProvider>,
  );

  return { ...result, openReviewComposer, toggleLanguage };
}

beforeEach(() => {
  navigateMock.mockReset();
  currentSearch = {};
});

afterEach(() => {
  cleanup();
});

describe("Navbar DOM and focus order", () => {
  it("places brand, utility controls, and search form in consistent DOM order without CSS order-* classes for standard users", () => {
    const { container } = renderNavbar({ isAdmin: false, language: "es" });

    const nav = screen.getByRole("navigation", { name: translations.es.nav.main });
    expect(nav).toHaveClass("flex-wrap", "md:flex-nowrap");

    for (const element of container.querySelectorAll("*")) {
      const className = typeof element.className === "string" ? element.className : "";
      expect(className).not.toMatch(CSS_ORDER_CLASS_PATTERN);
    }

    const focusable = Array.from(nav.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    expect(focusable).toEqual([
      screen.getByRole("link", { name: translations.es.nav.home }),
      screen.getByRole("button", { name: translations.es.language.switchToEnglish }),
      screen.getByRole("searchbox", { name: translations.es.nav.searchLabel }),
      screen.getByRole("button", { name: translations.es.nav.search }),
    ]);

    const form = nav.querySelector("form");
    expect(form).not.toBeNull();
    expect(form).toHaveClass("w-full", "md:ml-auto", "md:max-w-xl", "md:flex-1");
  });

  it("places brand, all admin utility controls, and search form in consistent DOM order without CSS order-* classes for admins", () => {
    const { container, openReviewComposer } = renderNavbar({ isAdmin: true, language: "en" });

    const nav = screen.getByRole("navigation", { name: translations.en.nav.main });

    for (const element of container.querySelectorAll("*")) {
      const className = typeof element.className === "string" ? element.className : "";
      expect(className).not.toMatch(CSS_ORDER_CLASS_PATTERN);
    }

    const brandLink = screen.getByRole("link", { name: translations.en.nav.home });
    const languageButton = screen.getByRole("button", {
      name: translations.en.language.switchToSpanish,
    });
    const addButton = screen.getByRole("button", { name: translations.en.personal.add });
    const adminDialogButton = screen.getByRole("button", {
      name: translations.en.personal.access,
    });
    const searchInput = screen.getByRole("searchbox", { name: translations.en.nav.searchLabel });
    const searchSubmit = screen.getByRole("button", { name: translations.en.nav.search });

    const focusable = Array.from(nav.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    expect(focusable).toEqual([
      brandLink,
      languageButton,
      addButton,
      adminDialogButton,
      searchInput,
      searchSubmit,
    ]);

    fireEvent.click(addButton);
    expect(openReviewComposer).toHaveBeenCalledTimes(1);
  });

  it("preserves search submission and urlQuery synchronization", () => {
    currentSearch = { q: "react" };
    renderNavbar({ isAdmin: false, language: "en" });

    const searchInput = screen.getByRole("searchbox", { name: translations.en.nav.searchLabel });
    expect(searchInput).toHaveValue("react");

    fireEvent.change(searchInput, { target: { value: "  typescript  " } });
    fireEvent.submit(searchInput.closest("form")!);

    expect(navigateMock).toHaveBeenCalledWith({
      to: "/",
      search: { q: "typescript" },
    });
  });
});
