import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { lazy, Suspense, useEffect, type ReactNode } from "react";
import { BookOpenCheck } from "lucide-react";

import appCss from "../styles.css?url";
import { CourseRateProvider } from "@/components/course-rate-provider";
import { LanguageProvider } from "@/components/language-provider";
import { Navbar } from "@/components/navbar";
import { Toaster } from "@/components/ui/sonner";
import { catalogOptions } from "@/lib/catalog-queries";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";

const ReviewComposer = lazy(() =>
  import("@/components/review-composer").then((module) => ({
    default: module.ReviewComposer,
  })),
);

export function ReviewComposerSlot() {
  const { isComposerOpen } = useCourseRate();
  if (!isComposerOpen) return null;

  return (
    <Suspense fallback={null}>
      <ReviewComposer />
    </Suspense>
  );
}

function NotFoundComponent() {
  const { copy } = useLanguage();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <BookOpenCheck className="mx-auto size-10 text-primary" aria-hidden="true" />
        <h1 className="mt-5 font-display text-5xl font-bold text-foreground">404</h1>
        <h2 className="mt-3 font-display text-xl font-semibold text-foreground">
          {copy.root.notFoundTitle}
        </h2>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          {copy.root.notFoundDescription}
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
        >
          {copy.root.backHome}
        </Link>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  const { copy } = useLanguage();
  useEffect(() => {
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-xl font-semibold tracking-tight text-foreground">
          {copy.root.errorTitle}
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{copy.root.errorDescription}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover"
          >
            {copy.root.retry}
          </button>
          <Link
            to="/"
            className="rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            {copy.root.backHome}
          </Link>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  loader: ({ context }) =>
    context.queryClient.ensureInfiniteQueryData(catalogOptions()).then(() => undefined),
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "CourseRate — Reseñas de cursos de tecnología" },
      {
        name: "description",
        content: "Reseñas honestas de cursos de tecnología y educación online.",
      },
      { name: "author", content: "CourseRate" },
      { property: "og:title", content: "CourseRate — Reseñas de cursos de tecnología" },
      {
        property: "og:description",
        content: "Opiniones reales para elegir mejor tu próximo curso.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: "/favicon.png" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600;700&family=Manrope:wght@500;600;700;800&display=swap",
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="es" className="dark">
      <head>
        <HeadContent />
      </head>
      <body>
        <LanguageProvider>{children}</LanguageProvider>
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { copy } = useLanguage();

  return (
    <QueryClientProvider client={queryClient}>
      <CourseRateProvider>
        <div className="min-h-screen bg-background text-foreground">
          <Navbar />
          <Outlet />
          <footer className="border-t border-border">
            <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
              <Link to="/" className="flex items-center gap-2 font-display font-bold">
                <img
                  src="/favicon.png"
                  alt=""
                  width={24}
                  height={24}
                  loading="lazy"
                  className="size-6 shrink-0 object-contain"
                />
                Course<span className="-ml-2 text-primary">Rate</span>
              </Link>
              <p className="text-xs leading-5 text-muted-foreground">{copy.root.footerTagline}</p>
              <p className="text-xs text-muted-foreground">{copy.root.footerNote}</p>
            </div>
          </footer>
        </div>
        <ReviewComposerSlot />
        <Toaster theme="dark" position="bottom-right" />
      </CourseRateProvider>
    </QueryClientProvider>
  );
}
