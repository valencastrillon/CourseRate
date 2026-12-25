import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { count, desc, eq } from "drizzle-orm";
import { ownerCourseSchema, visitorCommentSchema } from "./personal-courses";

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
        mapped.length && data.offset + mapped.length < total
          ? data.offset + mapped.length
          : null,
    };
  });

export const saveOwnerCourse = createServerFn({ method: "POST" })
  .inputValidator(ownerCourseSchema)
  .handler(async ({ data }) => {
    const { requireAdministrator } = await import("./admin.server");
    await requireAdministrator();
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    const row = {
      title: data.courseName,
      platform: data.platform,
      instructor: data.instructor,
      category: data.category,
      rating: data.rating,
      status: data.status,
      pros: data.pros,
      cons: data.cons,
      verdict: data.comment,
      url: data.courseUrl ?? "",
      is_example: false,
      example_rating: null,
    };
    if (data.courseId) {
      const [updated] = await db
        .update(courses)
        .set(row)
        .where(eq(courses.id, data.courseId))
        .returning({ id: courses.id });
      if (!updated) throw new Error("No se pudo actualizar el curso.");
      return updated.id;
    }
    const id = crypto.randomUUID();
    await db.insert(courses).values({ ...row, id });
    return id;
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
  "puta", "puto", "putas", "putos", "mierda", "cabron", "cabrona", "pendejo", "pendeja",
  "idiota", "imbecil", "estupido", "estupida", "marica", "maricon", "malparido", "malparida",
  "gonorrea", "hijueputa", "hp", "verga", "chimba", "culo", "coño", "joder", "follar",
  "chingar", "pinche", "zorra", "perra", "bastardo", "bastarda", "carajo", "gilipollas",
  "capullo", "soplapollas", "fuck", "shit", "bitch", "asshole", "bastard", "dick", "cunt",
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
  .inputValidator(visitorCommentSchema)
  .handler(async ({ data }) => {
    // Honeypot: silently ignore bot submissions
    const honeypot = (data as { website?: string }).website;
    if (honeypot && honeypot.trim().length > 0) {
      return { ok: true };
    }
    if (containsProfanity(data.author) || containsProfanity(data.comment)) {
      throw new Error("Tu comentario contiene lenguaje inapropiado y no puede ser publicado.");
    }
    const { db } = await import("@/db");
    const { courseComments, signInAttempts } = await import("../../drizzle/schema");
    const { getRequestHeader } = await import("@tanstack/react-start/server");
    const ip =
      getRequestHeader("x-nf-client-connection-ip") ??
      getRequestHeader("cf-connecting-ip") ??
      getRequestHeader("x-forwarded-for")?.split(",")[0]?.trim() ??
      "unknown";
    const rateKey = `comment:${ip}`;
    const now = new Date();
    const windowMs = 15 * 60 * 1000;
    const limit = 5;
    const [existing] = await db
      .select()
      .from(signInAttempts)
      .where(eq(signInAttempts.key, rateKey))
      .limit(1);
    if (!existing || now.getTime() - existing.window_start.getTime() > windowMs) {
      await db
        .insert(signInAttempts)
        .values({ key: rateKey, attempts: 1, window_start: now })
        .onConflictDoUpdate({
          target: signInAttempts.key,
          set: { attempts: 1, window_start: now },
        });
    } else if (existing.attempts >= limit) {
      throw new Error("Has enviado demasiados comentarios. Intenta de nuevo en unos minutos.");
    } else {
      await db
        .update(signInAttempts)
        .set({ attempts: existing.attempts + 1 })
        .where(eq(signInAttempts.key, rateKey));
    }
    try {
      await db.insert(courseComments).values({
        course_id: data.courseId,
        author: data.author,
        comment: data.comment,
      });
    } catch {
      throw new Error("No se pudo publicar el comentario. Comprueba que el curso existe.");
    }
    return { ok: true };
  });

export const getCourseData = createServerFn({ method: "GET" })
  .inputValidator(z.object({ courseId: z.string().min(1).max(150) }))
  .handler(async ({ data }) => {
    const { db } = await import("@/db");
    const { courses } = await import("../../drizzle/schema");
    const { mapCourse } = await import("./catalog.server");
    const [row] = await db
      .select()
      .from(courses)
      .where(eq(courses.id, data.courseId))
      .limit(1);
    return row
      ? mapCourse({
          ...row,
          created_at: row.created_at.toISOString(),
        })
      : null;
  });
