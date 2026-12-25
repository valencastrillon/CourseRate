import { z } from "zod";
import { COURSE_CATEGORIES } from "@/lib/courses";

export const ownerCourseSchema = z.object({
  courseId: z.string().max(150).optional(),
  courseName: z.string().trim().min(1).max(200),
  platform: z.string().trim().min(1).max(100),
  instructor: z.string().trim().max(150),
  category: z.enum(COURSE_CATEGORIES),
  courseUrl: z
    .union([z.literal(""), z.url().refine((url) => /^https?:\/\//i.test(url))])
    .optional(),
  rating: z.number().int().min(1).max(5),
  status: z.enum(["Completado", "En curso", "Abandonado"]),
  pros: z.string().trim().max(2000),
  cons: z.string().trim().max(2000),
  comment: z.string().trim().min(20).max(4000),
  anonymous: z.boolean(),
  author: z.string().max(80).optional(),
});
export const visitorCommentSchema = z
  .object({
    courseId: z.string().min(1).max(150),
    author: z.string().trim().max(80),
    anonymous: z.boolean(),
    comment: z.string().trim().min(3).max(2000),
  })
  .strict()
  .transform((input) => ({
    courseId: input.courseId,
    author: input.anonymous || !input.author ? "Anónimo" : input.author,
    comment: input.comment,
  }));
export const COMMENT_RATE_LIMIT_ERROR =
  "Has enviado demasiados comentarios. Intenta de nuevo en unos minutos.";
export function isCommentRateLimitError(error: unknown): boolean {
  return error instanceof Error && error.message.includes(COMMENT_RATE_LIMIT_ERROR);
}
export function requireOwner(isAdmin: boolean) {
  if (!isAdmin) throw new Error("Acceso exclusivo de la administradora.");
}
export interface CourseComment {
  id: string;
  course_id: string;
  author: string;
  comment: string;
  created_at: string;
  is_example: boolean;
}
