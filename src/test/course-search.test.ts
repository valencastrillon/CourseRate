import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { parseCourseSearch } from "@/lib/course-search";
import { routeTree } from "@/routeTree.gen";

describe("parseCourseSearch", () => {
  it("returns undefined fields when no search parameters are provided", () => {
    expect(parseCourseSearch({})).toEqual({
      q: undefined,
      categoria: undefined,
      estrellas: undefined,
    });
  });

  it("preserves valid string q, categoria, and numeric estrellas values", () => {
    expect(
      parseCourseSearch({
        q: "React",
        categoria: "Programación",
        estrellas: 4.5,
      }),
    ).toEqual({
      q: "React",
      categoria: "Programación",
      estrellas: 4.5,
    });
  });

  it("coerces finite numeric string estrellas values including zero and decimals", () => {
    expect(parseCourseSearch({ estrellas: "4" }).estrellas).toBe(4);
    expect(parseCourseSearch({ estrellas: "4.5" }).estrellas).toBe(4.5);
    expect(parseCourseSearch({ estrellas: "0" }).estrellas).toBe(0);
    expect(parseCourseSearch({ estrellas: 0 }).estrellas).toBe(0);
  });

  it("treats missing or non-string q and categoria values as undefined", () => {
    expect(
      parseCourseSearch({
        q: 123,
        categoria: ["IA"],
      }),
    ).toEqual({
      q: undefined,
      categoria: undefined,
      estrellas: undefined,
    });

    expect(
      parseCourseSearch({
        q: null,
        categoria: true,
      }),
    ).toEqual({
      q: undefined,
      categoria: undefined,
      estrellas: undefined,
    });
  });

  it("ignores invalid, empty, non-finite, or non-numeric estrellas values", () => {
    for (const invalid of [
      "",
      "   ",
      "abc",
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
      "Infinity",
      "-Infinity",
      null,
      undefined,
      true,
      false,
      {},
      [],
    ]) {
      expect(parseCourseSearch({ estrellas: invalid }).estrellas).toBeUndefined();
    }
  });

  it("parses search parameters through the TanStack Router index route", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const validMatches = router.matchRoutes("/", {
      q: "React",
      categoria: "Programación",
      estrellas: "4.5",
    });
    expect(validMatches.at(-1)?.search).toEqual({
      q: "React",
      categoria: "Programación",
      estrellas: 4.5,
    });

    const invalidMatches = router.matchRoutes("/", {
      q: 42,
      categoria: null,
      estrellas: "not-a-number",
    });
    expect(invalidMatches.at(-1)?.search).toEqual({
      q: undefined,
      categoria: undefined,
      estrellas: undefined,
    });
  });
});
