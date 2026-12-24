import { describe, expect, it } from "vitest";

import { filterCourses, INITIAL_COURSES, INITIAL_REVIEWS } from "@/lib/courses";
import {
  getCourseSearchText,
  getCourseTitle,
  getCourseVerdict,
  getReviewContent,
} from "@/lib/translations";

describe("language localization rules", () => {
  it("searches with the visible English course title and category", () => {
    const byTitle = filterCourses(INITIAL_COURSES, {
      query: "Organize Your Life",
      getLocalizedSearchText: (course) => getCourseSearchText(course, "en"),
    });
    const byCategory = filterCourses(INITIAL_COURSES, {
      query: "Programming",
      getLocalizedSearchText: (course) => getCourseSearchText(course, "en"),
    });

    expect(byTitle.map((course) => course.id)).toEqual(["notion-productividad"]);
    expect(byCategory.map((course) => course.id)).toEqual([
      "react-basics-meta",
      "unity-junior-programmer",
    ]);
  });

  it("keeps canonical course records unchanged when titles are localized", () => {
    const course = INITIAL_COURSES.find((item) => item.id === "python-data-science");
    if (!course) throw new Error("Missing Python fixture");

    expect(getCourseTitle(course, "en")).toBe("Python for Data Science and Machine Learning");
    expect(course.title).toBe("Python para Data Science y Machine Learning");
    expect(getCourseTitle(course, "es")).toBe(course.title);
  });

  it("keeps administrator edits in their original language after converting a sample course", () => {
    const sample = INITIAL_COURSES.find((course) => course.id === "python-data-science");
    if (!sample) throw new Error("Missing fixture");
    const course = {
      ...sample,
      isExample: false,
      title: "Mi curso de Python",
      verdict: "Mi experiencia personal",
    };
    expect(getCourseTitle(course, "en")).toBe("Mi curso de Python");
    expect(getCourseVerdict(course, "en")).toBe("Mi experiencia personal");
  });

  it("provides English content for every built-in sample review", () => {
    for (const review of INITIAL_REVIEWS) {
      expect(getReviewContent(review, "en").comment).not.toBe(review.comment);
      expect(getReviewContent(review, "es").comment).toBe(review.comment);
    }
  });
});
