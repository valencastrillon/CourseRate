import { describe, expect, it, vi, beforeEach } from "vitest";
import { ownerCourseSchema, visitorCommentSchema, requireOwner } from "@/lib/personal-courses";

const access = vi.hoisted(() => ({ admin: false }));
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
vi.mock("@/lib/admin.server", () => ({
  requireAdministrator: async () => requireOwner(access.admin),
}));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: db }));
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
  vi.clearAllMocks();
  db.row = {};
  db.from.mockReturnValue(db);
  db.update.mockImplementation((row) => {
    db.row = row;
    return {
      eq: () => ({
        select: () => ({ single: async () => ({ data: { id: "course" }, error: null }) }),
      }),
    };
  });
  db.insert.mockImplementation(async (row) => {
    db.row = row;
    return { error: null };
  });
});
describe("Personal course rules", () => {
  it("refuses course creation by a visitor before accessing the data", async () => {
    await expect(saveOwnerCourse({ data: input })).rejects.toThrow("administradora");
    expect(db.from).not.toHaveBeenCalled();
  });
  it("refuses course updates by a visitor", async () => {
    await expect(saveOwnerCourse({ data: { ...input, courseId: "course" } })).rejects.toThrow(
      "administradora",
    );
    expect(db.update).not.toHaveBeenCalled();
  });
  it("refuses course deletion by a visitor", async () => {
    await expect(deleteOwnerCourse({ data: { courseId: "course" } })).rejects.toThrow(
      "administradora",
    );
    expect(db.delete).not.toHaveBeenCalled();
  });
  it("replaces the owner's previous rating with exactly the new rating, not an average", async () => {
    access.admin = true;
    await saveOwnerCourse({ data: { ...input, courseId: "course", rating: 5 } });
    await saveOwnerCourse({ data: { ...input, courseId: "course", rating: 2 } });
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
});
