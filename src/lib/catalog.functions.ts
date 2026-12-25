import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { count, desc, eq } from "drizzle-orm";
import { ownerCourseSchema, visitorCommentSchema } from "./personal-courses";
import {
  mapCommentIssues,
  mapOwnerCourseIssues,
  type PublishCommentResult,
  type SaveOwnerCourseResult,
} from "./form-errors";

export const getCatalog = createServerFn({ method: "GET" })
  .inputValidator(z.object({ offset: z.number().int().min(0) }))
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    const [countResult, rows] = await Promise.all([
      db.select({ total: count() }).from(courses),
      db
        .select()
        .from(courses)
        .orderBy(desc(courses.created_at), courses.id)
        .limit(50)
        .offset(data.offset),
    ]);
    const total = countResult[0]?.total ?? 0;
    const { mapCourse } = await import("./catalog.server");
    const mapped = rows.map((row) =>
      mapCourse({
        ...row,
        created_at: row.created_at.toISOString(),
      }),
    );
    return {
      courses: mapped,
      nextOffset:
        mapped.length && data.offset + mapped.length < total ? data.offset + mapped.length : null,
    };
  });

export const saveOwnerCourse = createServerFn({ method: "POST" })
  .inputValidator(z.unknown())
  .handler(async ({ data }): Promise<SaveOwnerCourseResult> => {
    const { requireAdministrator } = await import("./admin.server");
    try {
      await requireAdministrator();
    } catch {
      return { ok: false, code: "unauthorized" };
    }
    const parsed = ownerCourseSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        code: "validation",
        fieldErrors: mapOwnerCourseIssues(parsed.error),
      };
    }
    const valid = parsed.data;
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    const row = {
      title: valid.courseName,
      platform: valid.platform,
      instructor: valid.instructor,
      category: valid.category,
      rating: valid.rating,
      status: valid.status,
      pros: valid.pros,
      cons: valid.cons,
      verdict: valid.comment,
      url: valid.courseUrl ?? "",
      is_example: false,
      example_rating: null,
    };
    if (valid.courseId) {
      const [updated] = await db
        .update(courses)
        .set(row)
        .where(eq(courses.id, valid.courseId))
        .returning({ id: courses.id });
      if (!updated) {
        return { ok: false, code: "course_not_found" };
      }
      return { ok: true, courseId: updated.id };
    }
    const id = crypto.randomUUID();
    await db.insert(courses).values({ ...row, id });
    return { ok: true, courseId: id };
  });

export const deleteOwnerCourse = createServerFn({ method: "POST" })
  .inputValidator(z.object({ courseId: z.string().min(1).max(150) }))
  .handler(async ({ data }) => {
    const { requireAdministrator } = await import("./admin.server");
    await requireAdministrator();
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    await db.delete(courses).where(eq(courses.id, data.courseId));
    return { ok: true };
  });

export const getCourseComments = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({ courseId: z.string().min(1).max(150), offset: z.number().int().min(0) }),
  )
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { courseComments } = await import("../../drizzle/schema");
    const [countResult, rows] = await Promise.all([
      db
        .select({ total: count() })
        .from(courseComments)
        .where(eq(courseComments.course_id, data.courseId)),
      db
        .select({
          id: courseComments.id,
          course_id: courseComments.course_id,
          author: courseComments.author,
          comment: courseComments.comment,
          created_at: courseComments.created_at,
          is_example: courseComments.is_example,
        })
        .from(courseComments)
        .where(eq(courseComments.course_id, data.courseId))
        .orderBy(desc(courseComments.created_at), courseComments.id)
        .limit(20)
        .offset(data.offset),
    ]);
    const total = countResult[0]?.total ?? 0;
    const comments = rows.map((c) => ({
      ...c,
      created_at: c.created_at.toISOString(),
    }));
    return {
      comments,
      total,
      nextOffset: comments.length ? data.offset + comments.length : null,
    };
  });

const BLOCKED_WORDS = [
  "puta",
  "puto",
  "putas",
  "putos",
  "mierda",
  "cabron",
  "cabrona",
  "pendejo",
  "pendeja",
  "idiota",
  "imbecil",
  "estupido",
  "estupida",
  "marica",
  "maricon",
  "malparido",
  "malparida",
  "gonorrea",
  "hijueputa",
  "hp",
  "verga",
  "chimba",
  "culo",
  "coño",
  "joder",
  "follar",
  "chingar",
  "pinche",
  "zorra",
  "perra",
  "bastardo",
  "bastarda",
  "carajo",
  "gilipollas",
  "capullo",
  "soplapollas",
  "fuck",
  "shit",
  "bitch",
  "asshole",
  "bastard",
  "dick",
  "cunt",
];

function containsProfanity(text: string): boolean {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[@4]/g, "a")
    .replace(/3/g, "e")
    .replace(/[1!]/g, "i")
    .replace(/0/g, "o")
    .replace(/\$/g, "s");
  return BLOCKED_WORDS.some((word) => new RegExp(`\\b${word}\\b`, "i").test(normalized));
}

export const publishComment = createServerFn({ method: "POST" })
  .inputValidator(z.unknown())
  .handler(async ({ data }): Promise<PublishCommentResult> => {
    // Honeypot: silently ignore bot submissions
    if (
      typeof data === "object" &&
      data !== null &&
      "website" in data &&
      typeof (data as { website?: unknown }).website === "string" &&
      (data as { website: string }).website.trim().length > 0
    ) {
      return { ok: true };
    }
    const parsed = visitorCommentSchema.safeParse(data);
    if (!parsed.success) {
      return {
        ok: false,
        code: "validation",
        fieldErrors: mapCommentIssues(parsed.error),
      };
    }
    const valid = parsed.data;
    if (containsProfanity(valid.author) || containsProfanity(valid.comment)) {
      return { ok: false, code: "profanity" };
    }
    const { checkRateLimits, getClientIp } = await import("./rate-limit.server");
    const allowed = await checkRateLimits([
      { key: `comment:${getClientIp()}`, limit: 5, windowMs: 15 * 60 * 1000 },
      { key: "comment-global", limit: 50, windowMs: 60 * 60 * 1000 },
    ]);
    if (!allowed) {
      return { ok: false, code: "rate_limit" };
    }
    const { db } = await import("@/db");
    const { courseComments } = await import("../../drizzle/schema");
    try {
      await db.insert(courseComments).values({
        course_id: valid.courseId,
        author: valid.author,
        comment: valid.comment,
      });
    } catch {
      return { ok: false, code: "course_not_found" };
    }
    return { ok: true };
  });

export const getCourseData = createServerFn({ method: "GET" })
  .inputValidator(z.object({ courseId: z.string().min(1).max(150) }))
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    const { mapCourse } = await import("./catalog.server");
    const [row] = await db.select().from(courses).where(eq(courses.id, data.courseId)).limit(1);
    return row
      ? mapCourse({
          ...row,
          created_at: row.created_at.toISOString(),
        })
      : null;
  });
