import { describe, expect, it, vi } from "vitest";

import {
  filterCourses,
  getUpdatedDistribution,
  getUpdatedRating,
  INITIAL_COURSES,
  slugifyCourseName,
} from "@/lib/courses";

describe("Course catalog rules", () => {
  it("searches instructors without requiring accents", () => {
    const results = filterCourses(INITIAL_COURSES, { query: "jose portilla" });

    expect(results).toHaveLength(1);
    expect(results[0]?.id).toBe("python-data-science");
  });

  it("combines category and minimum-star filters", () => {
    const results = filterCourses(INITIAL_COURSES, { category: "Datos", minRating: 4.7 });

    expect(results.map((course) => course.id)).toEqual(["python-data-science"]);
  });

  it("skips localized text lookup when query is empty or whitespace-only", () => {
    const getLocalizedSearchText = vi.fn(() => "localized");

    const emptyResults = filterCourses(INITIAL_COURSES, {
      query: "",
      category: "Datos",
      minRating: 4.5,
      getLocalizedSearchText,
    });
    const whitespaceResults = filterCourses(INITIAL_COURSES, {
      query: "   \t\n  ",
      category: "Datos",
      minRating: 4.5,
      getLocalizedSearchText,
    });

    expect(emptyResults.length).toBeGreaterThan(0);
    expect(whitespaceResults).toEqual(emptyResults);
    expect(getLocalizedSearchText).not.toHaveBeenCalled();
  });

  it("skips localized text lookup for courses excluded by category or minRating", () => {
    const getLocalizedSearchText = vi.fn(() => "");
    const eligibleCourses = INITIAL_COURSES.filter(
      (course) => course.category === "Datos" && course.rating >= 4.7,
    );

    const results = filterCourses(INITIAL_COURSES, {
      query: "python",
      category: "Datos",
      minRating: 4.7,
      getLocalizedSearchText,
    });

    expect(results.map((course) => course.id)).toEqual(["python-data-science"]);
    expect(getLocalizedSearchText).toHaveBeenCalledTimes(eligibleCourses.length);
    for (const course of eligibleCourses) {
      expect(getLocalizedSearchText).toHaveBeenCalledWith(course);
    }
  });

  it("excludes courses with NaN ratings", () => {
    const baseCourse = INITIAL_COURSES[0];
    if (!baseCourse) throw new Error("Expected at least one initial course");
    const nanCourse = { ...baseCourse, id: "nan-rating-course", rating: Number.NaN };
    const getLocalizedSearchText = vi.fn(() => "localized");

    const results = filterCourses([nanCourse], {
      query: "python",
      minRating: 0,
      getLocalizedSearchText,
    });

    expect(results).toEqual([]);
    expect(getLocalizedSearchText).not.toHaveBeenCalled();
  });

  it("includes a new rating in the exact course average", () => {
    expect(getUpdatedRating(4, 1, 5)).toBe(4.5);
    expect(getUpdatedRating(4.5, 3, 2)).toBe(3.9);
  });

  it("moves a new vote into its matching distribution row", () => {
    const result = getUpdatedDistribution(
      [
        { stars: 5, percentage: 100 },
        { stars: 4, percentage: 0 },
      ],
      1,
      4,
    );

    expect(result).toEqual([
      { stars: 5, percentage: 50 },
      { stars: 4, percentage: 50 },
    ]);
  });

  it("creates readable identifiers for newly reviewed courses", () => {
    expect(slugifyCourseName("Diseño Ágil & Prototipos")).toBe("diseno-agil-prototipos");
  });
});
