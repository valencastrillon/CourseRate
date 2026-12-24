import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ownerCourseSchema, visitorCommentSchema } from "./personal-courses";

export const getCatalog = createServerFn({ method: "GET" })
  .inputValidator(z.object({ offset: z.number().int().min(0) }))
  .handler(async ({ data }) => {
    const { publicClient } = await import("./catalog.server");
    const {
      data: rows,
      error,
      count,
    } = await publicClient()
      .from("courses")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.offset, data.offset + 49);
    if (error) throw new Error("No se pudieron cargar los cursos.");
    const { mapCourse } = await import("./catalog.server");
    const courses = (rows ?? []).map(mapCourse);
    return {
      courses,
      nextOffset:
        courses.length && data.offset + courses.length < (count ?? 0)
          ? data.offset + courses.length
          : null,
    };
  });
export const saveOwnerCourse = createServerFn({ method: "POST" })
  .inputValidator(ownerCourseSchema)
  .handler(async ({ data }) => {
    const { requireAdministrator } = await import("./admin.server");
    await requireAdministrator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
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
      const { data: updated, error } = await supabaseAdmin
        .from("courses")
        .update(row)
        .eq("id", data.courseId)
        .select("id")
        .single();
      if (error || !updated) throw new Error("No se pudo actualizar el curso.");
      return updated.id;
    }
    const id = crypto.randomUUID();
    const { error } = await supabaseAdmin.from("courses").insert({ ...row, id });
    if (error) throw new Error("No se pudo guardar el curso.");
    return id;
  });
export const deleteOwnerCourse = createServerFn({ method: "POST" })
  .inputValidator(z.object({ courseId: z.string().min(1).max(150) }))
  .handler(async ({ data }) => {
    const { requireAdministrator } = await import("./admin.server");
    await requireAdministrator();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("courses").delete().eq("id", data.courseId);
    if (error) throw new Error("No se pudo borrar el curso.");
    return { ok: true };
  });
export const getCourseComments = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({ courseId: z.string().min(1).max(150), offset: z.number().int().min(0) }),
  )
  .handler(async ({ data }) => {
    // Comments are readable only through this function: the table has no direct public access.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const {
      data: comments,
      error,
      count,
    } = await supabaseAdmin
      .from("course_comments")
      .select("id, course_id, author, comment, created_at, is_example", { count: "exact" })
      .eq("course_id", data.courseId)
      .order("created_at", { ascending: false })
      .order("id")
      .range(data.offset, data.offset + 19);
    if (error) throw new Error("No se pudieron cargar los comentarios.");
    return {
      comments: comments ?? [],
      total: count ?? 0,
      nextOffset: (comments?.length ?? 0) ? data.offset + (comments?.length ?? 0) : null,
    };
  });
export const publishComment = createServerFn({ method: "POST" })
  .inputValidator(visitorCommentSchema)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("course_comments")
      .insert({ course_id: data.courseId, author: data.author, comment: data.comment });
    if (error) throw new Error("No se pudo publicar el comentario. Comprueba que el curso existe.");
    return { ok: true };
  });

export const getCourseData = createServerFn({ method: "GET" })
  .inputValidator(z.object({ courseId: z.string().min(1).max(150) }))
  .handler(async ({ data }) => {
    const { publicClient, mapCourse } = await import("./catalog.server");
    const { data: row, error } = await publicClient()
      .from("courses")
      .select("*")
      .eq("id", data.courseId)
      .maybeSingle();
    if (error) throw new Error("No se pudo cargar el curso.");
    return row ? mapCourse(row) : null;
  });
