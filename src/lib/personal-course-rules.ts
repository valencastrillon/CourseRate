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
