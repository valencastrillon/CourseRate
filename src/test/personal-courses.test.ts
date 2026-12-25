import { describe, expect, it, vi, beforeEach } from "vitest";
import {
  COMMENT_RATE_LIMIT_ERROR,
  isCommentRateLimitError,
  ownerCourseSchema,
  visitorCommentSchema,
  requireOwner,
} from "@/lib/personal-courses";
import { courseComments, signInAttempts } from "../../drizzle/schema";

const access = vi.hoisted(() => ({ admin: false }));
const headers = vi.hoisted(() => ({ current: {} as Record<string, string | undefined> }));
const rateBuckets = vi.hoisted(() => new Map<string, number>());
const commentInserts = vi.hoisted(() => [] as Record<string, unknown>[]);
const db = vi.hoisted(() => ({
  row: {} as Record<string, unknown>,
  from: vi.fn(),
  update: vi.fn(),
  insert: vi.fn(),
  delete: vi.fn(),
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
vi.mock("@tanstack/react-start/server", () => ({
  getRequestHeader: (name: string) => headers.current[name.toLowerCase()],
}));
vi.mock("@/lib/admin.server", () => ({
  requireAdministrator: async () => requireOwner(access.admin),
}));
vi.mock("@/db", () => ({ db }));
import { saveOwnerCourse, deleteOwnerCourse, publishComment } from "@/lib/catalog.functions";
const input = {
  courseName: "Mi curso",
  platform: "Udemy",
  instructor: "Ana",
  category: "Programación" as const,
  rating: 3,
  status: "Completado" as const,
  pros: "Buenos ejercicios",
  cons: "Faltan ejemplos",
  comment: "Una experiencia personal con suficientes detalles.",
  anonymous: false,
};
beforeEach(() => {
  access.admin = false;
  headers.current = { "cf-connecting-ip": "203.0.113.10" };
  rateBuckets.clear();
  commentInserts.length = 0;
  vi.clearAllMocks();
  db.row = {};
  db.from.mockReturnValue(db);
  db.update.mockImplementation(() => ({
    set: (row: Record<string, unknown>) => {
      db.row = row;
      return {
        where: () => ({
          returning: async () => [{ id: "course" }],
        }),
      };
    },
  }));
  db.insert.mockImplementation((table: unknown) => {
    if (table === signInAttempts) {
      return {
        values: (val: { key: string }) => ({
          onConflictDoUpdate: () => ({
            returning: async () => {
              const next = (rateBuckets.get(val.key) ?? 0) + 1;
              rateBuckets.set(val.key, next);
              return [{ attempts: next }];
            },
          }),
        }),
      };
    }
    return {
      values: async (row: Record<string, unknown>) => {
        db.row = row;
        if (table === courseComments) {
          commentInserts.push(row);
        }
        return undefined;
      },
    };
  });
  db.delete.mockImplementation(() => ({
    where: async () => undefined,
  }));
});
describe("Personal course rules", () => {
  it("refuses course creation by a visitor before accessing the data", async () => {
    await expect(saveOwnerCourse({ data: input })).resolves.toEqual({
      ok: false,
      code: "unauthorized",
    });
    expect(db.from).not.toHaveBeenCalled();
    expect(db.insert).not.toHaveBeenCalled();
  });
  it("refuses course updates by a visitor", async () => {
    await expect(saveOwnerCourse({ data: { ...input, courseId: "course" } })).resolves.toEqual({
      ok: false,
      code: "unauthorized",
    });
    expect(db.update).not.toHaveBeenCalled();
  });
  it("returns typed validation field errors when saving an invalid owner course", async () => {
    access.admin = true;
    await expect(
      saveOwnerCourse({
        data: {
          ...input,
          courseName: "   ",
          courseUrl: "ftp://example.com/course",
          comment: "   corto   ",
        },
      }),
    ).resolves.toEqual({
      ok: false,
      code: "validation",
      fieldErrors: {
        courseName: "course_name_required",
        courseUrl: "course_url_invalid",
        comment: "verdict_too_short",
      },
    });
    expect(db.insert).not.toHaveBeenCalled();
  });
  it("returns course_not_found when updating a missing course record", async () => {
    access.admin = true;
    db.update.mockImplementationOnce(() => ({
      set: () => ({
        where: () => ({
          returning: async () => [],
        }),
      }),
    }));
    await expect(saveOwnerCourse({ data: { ...input, courseId: "missing" } })).resolves.toEqual({
      ok: false,
      code: "course_not_found",
    });
  });
  it("refuses course deletion by a visitor", async () => {
    await expect(deleteOwnerCourse({ data: { courseId: "course" } })).rejects.toThrow(
      "administradora",
    );
    expect(db.delete).not.toHaveBeenCalled();
  });
  it("replaces the owner's previous rating with exactly the new rating, not an average", async () => {
    access.admin = true;
    await expect(
      saveOwnerCourse({ data: { ...input, courseId: "course", rating: 5 } }),
    ).resolves.toEqual({
      ok: true,
      courseId: "course",
    });
    await expect(
      saveOwnerCourse({ data: { ...input, courseId: "course", rating: 2 } }),
    ).resolves.toEqual({
      ok: true,
      courseId: "course",
    });
    expect(db.row["rating"]).toBe(2);
    expect(db.row["is_example"]).toBe(false);
  });
  it("lets a visitor publish a named comment without updating the course", async () => {
    await publishComment({
      data: { courseId: "course", author: "Valen", anonymous: false, comment: "Buen contenido" },
    });
    expect(db.row).toEqual({ course_id: "course", author: "Valen", comment: "Buen contenido" });
    expect(db.update).not.toHaveBeenCalled();
  });
  it("hides the typed name when publishing anonymously", () => {
    expect(
      visitorCommentSchema.parse({
        courseId: "course",
        author: "Nombre privado",
        anonymous: true,
        comment: "Un comentario",
      }).author,
    ).toBe("Anónimo");
  });
  it("uses anonymous when no name was given", () => {
    expect(
      visitorCommentSchema.parse({
        courseId: "course",
        author: "  ",
        anonymous: false,
        comment: "Un comentario",
      }).author,
    ).toBe("Anónimo");
  });
  it("rejects any rating in a visitor comment", () => {
    expect(
      visitorCommentSchema.safeParse({
        courseId: "course",
        author: "Ana",
        anonymous: false,
        comment: "Buen curso",
        rating: 1,
      }).success,
    ).toBe(false);
  });
  it("limits owner ratings to whole stars from one to five", () => {
    for (const rating of [0, 6, 2.5])
      expect(ownerCourseSchema.safeParse({ ...input, rating }).success).toBe(false);
  });
  it("allows comments within the per-IP quota and rejects excess requests before inserting", async () => {
    const payload = {
      courseId: "course",
      author: "Valen",
      anonymous: false,
      comment: "Buen contenido",
    };
    for (let i = 0; i < 5; i++) {
      await expect(publishComment({ data: payload })).resolves.toEqual({ ok: true });
    }
    expect(commentInserts).toHaveLength(5);
    expect(rateBuckets.get("comment:203.0.113.10")).toBe(5);
    expect(rateBuckets.get("comment-global")).toBe(5);

    await expect(publishComment({ data: payload })).resolves.toEqual({
      ok: false,
      code: "rate_limit",
    });
    expect(commentInserts).toHaveLength(5);
    expect(rateBuckets.get("comment-global")).toBe(5);
  });
  it("enforces the global comment quota across distinct IPs without inserting", async () => {
    rateBuckets.set("comment-global", 50);
    headers.current = { "cf-connecting-ip": "198.51.100.77" };

    await expect(
      publishComment({
        data: { courseId: "course", author: "Ana", anonymous: false, comment: "Muy útil" },
      }),
    ).resolves.toEqual({
      ok: false,
      code: "rate_limit",
    });
    expect(commentInserts).toHaveLength(0);
    expect(db.insert).not.toHaveBeenCalledWith(courseComments);
  });
  it("falls back safely when proxy IP headers are absent and still enforces quotas", async () => {
    headers.current = {};
    const payload = {
      courseId: "course",
      author: "Ana",
      anonymous: false,
      comment: "Muy útil",
    };

    for (let i = 0; i < 5; i++) {
      await expect(publishComment({ data: payload })).resolves.toEqual({ ok: true });
    }
    expect(rateBuckets.get("comment:none")).toBe(5);
    expect(rateBuckets.get("comment-global")).toBe(5);

    await expect(publishComment({ data: payload })).resolves.toEqual({
      ok: false,
      code: "rate_limit",
    });
    expect(commentInserts).toHaveLength(5);
  });
  it("returns typed profanity, validation, honeypot, and course_not_found results for comments", async () => {
    await expect(
      publishComment({
        data: {
          courseId: "course",
          author: "Bot",
          anonymous: false,
          comment: "hi",
          website: "http://spam",
        },
      }),
    ).resolves.toEqual({ ok: true });
    expect(commentInserts).toHaveLength(0);

    await expect(
      publishComment({
        data: { courseId: "course", author: "Ana", anonymous: false, comment: "     " },
      }),
    ).resolves.toEqual({
      ok: false,
      code: "validation",
      fieldErrors: { comment: "comment_too_short" },
    });

    await expect(
      publishComment({
        data: { courseId: "course", author: "Ana", anonymous: false, comment: "This is shit" },
      }),
    ).resolves.toEqual({
      ok: false,
      code: "profanity",
    });
    expect(commentInserts).toHaveLength(0);

    db.insert.mockImplementationOnce((table: unknown) => {
      if (table === signInAttempts) {
        return {
          values: (val: { key: string }) => ({
            onConflictDoUpdate: () => ({
              returning: async () => {
                const next = (rateBuckets.get(val.key) ?? 0) + 1;
                rateBuckets.set(val.key, next);
                return [{ attempts: next }];
              },
            }),
          }),
        };
      }
      return { values: async () => undefined };
    });
    const origInsert = db.insert.getMockImplementation();
    db.insert.mockImplementation((table: unknown) => {
      if (table === courseComments) {
        return {
          values: async () => {
            throw new Error("FK violation");
          },
        };
      }
      return origInsert!(table);
    });
    await expect(
      publishComment({
        data: { courseId: "missing", author: "Ana", anonymous: false, comment: "Muy buen curso" },
      }),
    ).resolves.toEqual({
      ok: false,
      code: "course_not_found",
    });
  });
  it("identifies comment rate-limit errors for UI localization", () => {
    expect(isCommentRateLimitError(new Error(COMMENT_RATE_LIMIT_ERROR))).toBe(true);
    expect(isCommentRateLimitError(new Error("Generic error"))).toBe(false);
    expect(isCommentRateLimitError("string error")).toBe(false);
  });
});
