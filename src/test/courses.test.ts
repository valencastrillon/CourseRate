import { describe, expect, it } from "vitest";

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
