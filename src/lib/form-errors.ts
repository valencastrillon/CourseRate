import type { ZodError } from "zod";
import type { translations } from "@/lib/translations";

export type CommentField = "author" | "comment";

export type OwnerCourseField =
  | "courseName"
  | "platform"
  | "instructor"
  | "category"
  | "courseUrl"
  | "rating"
  | "status"
  | "pros"
  | "cons"
  | "comment";

export type FormErrorCode =
  "validation" | "profanity" | "rate_limit" | "course_not_found" | "unauthorized" | "unknown";

export type FieldErrorCode =
  | "course_name_required"
  | "course_name_too_long"
  | "platform_required"
  | "platform_too_long"
  | "instructor_too_long"
  | "category_invalid"
  | "course_url_invalid"
  | "rating_required"
  | "status_invalid"
  | "pros_too_long"
  | "cons_too_long"
  | "verdict_too_short"
  | "verdict_too_long"
  | "author_too_long"
  | "comment_too_short"
  | "comment_too_long"
  | "invalid_value";

export type FieldErrors<TField extends string = string> = Partial<Record<TField, FieldErrorCode>>;

export type FormActionFailure<
  TCode extends FormErrorCode = FormErrorCode,
  TField extends string = string,
> = {
  ok: false;
  code: TCode;
  fieldErrors?: FieldErrors<TField>;
};

export type PublishCommentErrorCode =
  "validation" | "profanity" | "rate_limit" | "course_not_found";

export type PublishCommentResult =
  { ok: true } | FormActionFailure<PublishCommentErrorCode, CommentField>;

export type SaveOwnerCourseErrorCode = "validation" | "course_not_found" | "unauthorized";

export type SaveOwnerCourseResult =
  { ok: true; courseId: string } | FormActionFailure<SaveOwnerCourseErrorCode, OwnerCourseField>;

type TranslationCopy = (typeof translations)["es"];

export function mapCommentIssues(error: ZodError): FieldErrors<CommentField> {
  const fieldErrors: FieldErrors<CommentField> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (field === "author" && !fieldErrors.author) {
      fieldErrors.author = issue.code === "too_big" ? "author_too_long" : "invalid_value";
    } else if (field === "comment" && !fieldErrors.comment) {
      fieldErrors.comment =
        issue.code === "too_big"
          ? "comment_too_long"
          : issue.code === "too_small"
            ? "comment_too_short"
            : "comment_too_short";
    }
  }

  return fieldErrors;
}

export function mapOwnerCourseIssues(error: ZodError): FieldErrors<OwnerCourseField> {
  const fieldErrors: FieldErrors<OwnerCourseField> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];
    if (typeof field !== "string") continue;

    switch (field) {
      case "courseName":
        if (!fieldErrors.courseName) {
          fieldErrors.courseName =
            issue.code === "too_big" ? "course_name_too_long" : "course_name_required";
        }
        break;
      case "platform":
        if (!fieldErrors.platform) {
          fieldErrors.platform =
            issue.code === "too_big" ? "platform_too_long" : "platform_required";
        }
        break;
      case "instructor":
        if (!fieldErrors.instructor) {
          fieldErrors.instructor =
            issue.code === "too_big" ? "instructor_too_long" : "invalid_value";
        }
        break;
      case "category":
        if (!fieldErrors.category) {
          fieldErrors.category = "category_invalid";
        }
        break;
      case "courseUrl":
        if (!fieldErrors.courseUrl) {
          fieldErrors.courseUrl = "course_url_invalid";
        }
        break;
      case "rating":
        if (!fieldErrors.rating) {
          fieldErrors.rating = "rating_required";
        }
        break;
      case "status":
        if (!fieldErrors.status) {
          fieldErrors.status = "status_invalid";
        }
        break;
      case "pros":
        if (!fieldErrors.pros) {
          fieldErrors.pros = issue.code === "too_big" ? "pros_too_long" : "invalid_value";
        }
        break;
      case "cons":
        if (!fieldErrors.cons) {
          fieldErrors.cons = issue.code === "too_big" ? "cons_too_long" : "invalid_value";
        }
        break;
      case "comment":
        if (!fieldErrors.comment) {
          fieldErrors.comment = issue.code === "too_big" ? "verdict_too_long" : "verdict_too_short";
        }
        break;
      default:
        break;
    }
  }

  return fieldErrors;
}

export function getFormErrorMessage(copy: TranslationCopy, code: FormErrorCode | null): string {
  if (!code) return "";
  if (code === "unknown") return copy.personal.error;
  return copy.validation.form[code] ?? copy.personal.error;
}

export function getFieldErrorProps(errorId: string, hasError: boolean) {
  return {
    "aria-invalid": hasError ? (true as const) : undefined,
    "aria-describedby": hasError ? errorId : undefined,
  };
}

export function getFieldErrorMessage(
  copy: TranslationCopy,
  code: FieldErrorCode | undefined,
): string {
  if (!code) return "";
  return copy.validation.fields[code] ?? copy.validation.fields.invalid_value;
}
