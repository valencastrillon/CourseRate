import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { courseComments, courses } from "../../drizzle/schema";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (reason?: unknown) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

interface MockCourseRow {
  id: string;
  title: string;
  platform: string;
  instructor: string;
  category: string;
  rating: number;
  status: string;
  pros: string;
  cons: string;
  verdict: string;
  url: string;
  is_example: boolean;
  example_rating: number | null;
  created_at: Date;
  duration: string;
  level: string;
  price: string;
  practical: boolean;
}

interface MockCommentRow {
  id: string;
  course_id: string;
  author: string;
  comment: string;
  created_at: Date;
  is_example: boolean;
}

const mockState = vi.hoisted(() => ({
  countQueryFactory: null as (() => Promise<Array<{ total: number }>>) | null,
  pageQueryFactory: null as (() => Promise<unknown[]>) | null,
  events: [] as string[],
  capturedLimit: null as number | null,
  capturedOffset: null as number | null,
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => {
    let validator: { parse: (input: unknown) => unknown } | undefined;
    const builder = {
      inputValidator: (input: typeof validator) => {
        validator = input;
        return builder;
      },
      handler: (handler: (arg: { data: unknown }) => unknown) => (arg: { data: unknown }) =>
        handler({ data: validator ? validator.parse(arg.data) : arg.data }),
    };
    return builder;
  },
}));

vi.mock("@/db", () => ({
  db: {
    select: (fields?: Record<string, unknown>) => {
      const isCount = Boolean(fields && "total" in fields);
      return {
        from: (table: unknown) => {
          if (isCount) {
            if (table === courses) {
              mockState.events.push("count:start");
              return mockState.countQueryFactory!();
            }
            if (table === courseComments) {
              return {
                where: () => {
                  mockState.events.push("count:start");
                  return mockState.countQueryFactory!();
                },
              };
            }
          }

          const buildPagination = () => ({
            orderBy: () => ({
              limit: (limit: number) => {
                mockState.capturedLimit = limit;
                return {
                  offset: (offset: number) => {
                    mockState.capturedOffset = offset;
                    mockState.events.push("page:start");
                    return mockState.pageQueryFactory!();
                  },
                };
              },
            }),
          });

          if (table === courses) {
            return buildPagination();
          }
          if (table === courseComments) {
            return {
              where: () => buildPagination(),
            };
          }

          throw new Error("Unexpected table in mock db.select");
        },
      };
    },
  },
}));

import { getCatalog, getCourseComments } from "@/lib/catalog.functions";

function makeCourseRow(id: string, createdAt = "2026-01-10T12:00:00.000Z"): MockCourseRow {
  return {
    id,
    title: `Curso ${id}`,
    platform: "Udemy",
    instructor: "Ana",
    category: "Programación",
    rating: 4,
    status: "Completado",
    pros: "Muy práctico",
    cons: "Un poco corto",
    verdict: "Excelente curso para aprender bases sólidas.",
    url: "https://example.com/course",
    is_example: false,
    example_rating: null,
    created_at: new Date(createdAt),
    duration: "10h",
    level: "Intermedio",
    price: "Pago",
    practical: true,
  };
}

function makeCommentRow(
  id: string,
  courseId: string,
  createdAt = "2026-01-12T15:30:00.000Z",
): MockCommentRow {
  return {
    id,
    course_id: courseId,
    author: "Valen",
    comment: `Comentario ${id}`,
    created_at: new Date(createdAt),
    is_example: false,
  };
}

describe("catalog server functions parallel queries", () => {
  beforeEach(() => {
    mockState.countQueryFactory = null;
    mockState.pageQueryFactory = null;
    mockState.events = [];
    mockState.capturedLimit = null;
    mockState.capturedOffset = null;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("getCatalog", () => {
    it("starts count and page queries concurrently before either resolves", async () => {
      const countDeferred = createDeferred<Array<{ total: number }>>();
      const pageDeferred = createDeferred<MockCourseRow[]>();

      mockState.countQueryFactory = () => countDeferred.promise;
      mockState.pageQueryFactory = () => pageDeferred.promise;

      const resultPromise = getCatalog({ data: { offset: 0 } });

      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      expect(mockState.capturedLimit).toBe(50);
      expect(mockState.capturedOffset).toBe(0);

      // Resolve page query before count query to confirm neither blocks the other
      pageDeferred.resolve([makeCourseRow("c1"), makeCourseRow("c2")]);
      countDeferred.resolve([{ total: 10 }]);

      const result = await resultPromise;
      expect(result.courses).toHaveLength(2);
      expect(result.courses[0]?.id).toBe("c1");
      expect(result.courses[1]?.id).toBe("c2");
      expect(result.nextOffset).toBe(2);
    });

    it("returns nextOffset as null on the final page", async () => {
      mockState.countQueryFactory = async () => [{ total: 52 }];
      mockState.pageQueryFactory = async () => [makeCourseRow("c51"), makeCourseRow("c52")];

      const result = await getCatalog({ data: { offset: 50 } });

      expect(mockState.capturedOffset).toBe(50);
      expect(result.courses).toHaveLength(2);
      expect(result.nextOffset).toBeNull();
    });

    it("handles empty results and out-of-range offsets", async () => {
      mockState.countQueryFactory = async () => [{ total: 0 }];
      mockState.pageQueryFactory = async () => [];

      const emptyResult = await getCatalog({ data: { offset: 0 } });
      expect(emptyResult).toEqual({ courses: [], nextOffset: null });

      mockState.countQueryFactory = async () => [{ total: 5 }];
      mockState.pageQueryFactory = async () => [];

      const outOfRangeResult = await getCatalog({ data: { offset: 100 } });
      expect(outOfRangeResult).toEqual({ courses: [], nextOffset: null });
    });

    it("rejects immediately when either query fails", async () => {
      const countDeferred = createDeferred<Array<{ total: number }>>();
      const pageDeferred = createDeferred<MockCourseRow[]>();

      mockState.countQueryFactory = () => countDeferred.promise;
      mockState.pageQueryFactory = () => pageDeferred.promise;

      const countFailPromise = getCatalog({ data: { offset: 0 } });
      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      countDeferred.reject(new Error("count query failed"));
      await expect(countFailPromise).rejects.toThrow("count query failed");

      mockState.events = [];
      const countDeferred2 = createDeferred<Array<{ total: number }>>();
      const pageDeferred2 = createDeferred<MockCourseRow[]>();
      mockState.countQueryFactory = () => countDeferred2.promise;
      mockState.pageQueryFactory = () => pageDeferred2.promise;

      const pageFailPromise = getCatalog({ data: { offset: 0 } });
      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      pageDeferred2.reject(new Error("page query failed"));
      await expect(pageFailPromise).rejects.toThrow("page query failed");
    });

    it("completes in one mocked round-trip delay instead of two", async () => {
      vi.useFakeTimers();
      const roundTripMs = 50;

      mockState.countQueryFactory = () =>
        new Promise((resolve) => setTimeout(() => resolve([{ total: 1 }]), roundTripMs));
      mockState.pageQueryFactory = () =>
        new Promise((resolve) => setTimeout(() => resolve([makeCourseRow("c1")]), roundTripMs));

      let settled = false;
      const resultPromise = getCatalog({ data: { offset: 0 } }).then((res) => {
        settled = true;
        return res;
      });

      // Allow dynamic imports to finish and both timers to be scheduled
      await vi.advanceTimersByTimeAsync(0);
      expect(settled).toBe(false);

      // A single round-trip delay is enough because both queries run concurrently
      await vi.advanceTimersByTimeAsync(roundTripMs);
      expect(settled).toBe(true);

      const result = await resultPromise;
      expect(result.courses).toHaveLength(1);
      expect(result.nextOffset).toBeNull();
    });
  });

  describe("getCourseComments", () => {
    it("starts count and page queries concurrently before either resolves", async () => {
      const countDeferred = createDeferred<Array<{ total: number }>>();
      const pageDeferred = createDeferred<MockCommentRow[]>();

      mockState.countQueryFactory = () => countDeferred.promise;
      mockState.pageQueryFactory = () => pageDeferred.promise;

      const resultPromise = getCourseComments({ data: { courseId: "course-1", offset: 0 } });

      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      expect(mockState.capturedLimit).toBe(20);
      expect(mockState.capturedOffset).toBe(0);

      pageDeferred.resolve([
        makeCommentRow("cm-1", "course-1", "2026-01-12T15:30:00.000Z"),
        makeCommentRow("cm-2", "course-1", "2026-01-11T10:00:00.000Z"),
      ]);
      countDeferred.resolve([{ total: 25 }]);

      const result = await resultPromise;
      expect(result).toEqual({
        comments: [
          {
            id: "cm-1",
            course_id: "course-1",
            author: "Valen",
            comment: "Comentario cm-1",
            created_at: "2026-01-12T15:30:00.000Z",
            is_example: false,
          },
          {
            id: "cm-2",
            course_id: "course-1",
            author: "Valen",
            comment: "Comentario cm-2",
            created_at: "2026-01-11T10:00:00.000Z",
            is_example: false,
          },
        ],
        total: 25,
        nextOffset: 2,
      });
    });

    it("preserves final page pagination shape and total count", async () => {
      mockState.countQueryFactory = async () => [{ total: 22 }];
      mockState.pageQueryFactory = async () => [
        makeCommentRow("cm-21", "course-1"),
        makeCommentRow("cm-22", "course-1"),
      ];

      const result = await getCourseComments({ data: { courseId: "course-1", offset: 20 } });

      expect(mockState.capturedOffset).toBe(20);
      expect(result.comments).toHaveLength(2);
      expect(result.total).toBe(22);
      expect(result.nextOffset).toBe(22);
    });

    it("handles empty comments and out-of-range offsets with accurate total", async () => {
      mockState.countQueryFactory = async () => [{ total: 0 }];
      mockState.pageQueryFactory = async () => [];

      const emptyResult = await getCourseComments({ data: { courseId: "course-1", offset: 0 } });
      expect(emptyResult).toEqual({ comments: [], total: 0, nextOffset: null });

      mockState.countQueryFactory = async () => [{ total: 7 }];
      mockState.pageQueryFactory = async () => [];

      const outOfRangeResult = await getCourseComments({
        data: { courseId: "course-1", offset: 40 },
      });
      expect(outOfRangeResult).toEqual({ comments: [], total: 7, nextOffset: null });
    });

    it("rejects immediately when either query fails", async () => {
      const countDeferred = createDeferred<Array<{ total: number }>>();
      const pageDeferred = createDeferred<MockCommentRow[]>();

      mockState.countQueryFactory = () => countDeferred.promise;
      mockState.pageQueryFactory = () => pageDeferred.promise;

      const countFailPromise = getCourseComments({ data: { courseId: "course-1", offset: 0 } });
      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      countDeferred.reject(new Error("comments count failed"));
      await expect(countFailPromise).rejects.toThrow("comments count failed");

      mockState.events = [];
      const countDeferred2 = createDeferred<Array<{ total: number }>>();
      const pageDeferred2 = createDeferred<MockCommentRow[]>();
      mockState.countQueryFactory = () => countDeferred2.promise;
      mockState.pageQueryFactory = () => pageDeferred2.promise;

      const pageFailPromise = getCourseComments({ data: { courseId: "course-1", offset: 0 } });
      await vi.waitFor(() => {
        expect(mockState.events).toEqual(["count:start", "page:start"]);
      });

      pageDeferred2.reject(new Error("comments page failed"));
      await expect(pageFailPromise).rejects.toThrow("comments page failed");
    });

    it("completes in one mocked round-trip delay instead of two", async () => {
      vi.useFakeTimers();
      const roundTripMs = 50;

      mockState.countQueryFactory = () =>
        new Promise((resolve) => setTimeout(() => resolve([{ total: 1 }]), roundTripMs));
      mockState.pageQueryFactory = () =>
        new Promise((resolve) =>
          setTimeout(() => resolve([makeCommentRow("cm-1", "course-1")]), roundTripMs),
        );

      let settled = false;
      const resultPromise = getCourseComments({
        data: { courseId: "course-1", offset: 0 },
      }).then((res) => {
        settled = true;
        return res;
      });

      await vi.advanceTimersByTimeAsync(0);
      expect(settled).toBe(false);

      await vi.advanceTimersByTimeAsync(roundTripMs);
      expect(settled).toBe(true);

      const result = await resultPromise;
      expect(result.comments).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.nextOffset).toBe(1);
    });
  });
});
