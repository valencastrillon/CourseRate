import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearch } from "@tanstack/react-router";
import { Plus, Search } from "lucide-react";
import logo from "@/assets/courserate-review-logo.asset.json";

import { LanguageSwitcher } from "@/components/language-switcher";
import { ProfileDialog } from "@/components/profile-dialog";
import { useCourseRate } from "@/lib/course-rate-context";
import { useLanguage } from "@/lib/language-context";

export function Navbar() {
  const navigate = useNavigate();
  const search = useSearch({ strict: false });
  const urlQuery = "q" in search && typeof search.q === "string" ? search.q : "";
  const [query, setQuery] = useState(urlQuery);
  const { openReviewComposer, isAdmin } = useCourseRate();
  const { copy } = useLanguage();

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanQuery = query.trim();
    navigate({ to: "/", search: cleanQuery ? { q: cleanQuery } : {} });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl">
      <nav
        className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3 sm:px-6 lg:px-8"
        aria-label={copy.nav.main}
      >
        <Link to="/" className="flex shrink-0 items-center gap-2.5" aria-label={copy.nav.home}>
          <img
            src={logo.url}
            alt=""
            width={36}
            height={36}
            className="size-9 shrink-0 object-contain"
          />
          <span className="hidden font-display text-lg font-bold tracking-tight text-foreground min-[420px]:inline">
            Course<span className="text-primary">Rate</span>
          </span>
        </Link>

        <form
          onSubmit={handleSearch}
          className="order-3 w-full md:order-2 md:mx-auto md:w-auto md:flex-1"
        >
          <label htmlFor="global-course-search" className="sr-only">
            {copy.nav.searchLabel}
          </label>
          <div className="relative mx-auto max-w-xl">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="global-course-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.nav.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-input bg-card pl-10 pr-12 text-sm text-foreground shadow-sm outline-hidden transition placeholder:text-muted-foreground/70 focus:border-primary/60 focus:ring-3 focus:ring-primary/10"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-primary"
              aria-label={copy.nav.search}
            >
              <Search className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </form>

        <div className="order-2 ml-auto flex shrink-0 items-center gap-2 md:order-3 md:ml-0">
          <LanguageSwitcher />
          {isAdmin && (
            <button
              type="button"
              onClick={() => openReviewComposer()}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-3.5 text-sm font-semibold text-primary-foreground shadow-glow transition-all hover:-translate-y-0.5 hover:bg-primary-hover"
              aria-label={copy.personal.add}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span className="hidden lg:inline">{copy.personal.add}</span>
            </button>
          )}
          <ProfileDialog />
        </div>
      </nav>
    </header>
  );
}
