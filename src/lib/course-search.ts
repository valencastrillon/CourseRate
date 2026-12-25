export interface CourseSearch {
  q?: string | undefined;
  categoria?: string | undefined;
  estrellas?: number | undefined;
}

export function parseCourseSearch(search: Record<string, unknown>): CourseSearch {
  const q = typeof search["q"] === "string" ? search["q"] : undefined;
  const categoria = typeof search["categoria"] === "string" ? search["categoria"] : undefined;

  let estrellas: number | undefined;
  const rawEstrellas = search["estrellas"];
  if (typeof rawEstrellas === "number") {
    if (Number.isFinite(rawEstrellas)) {
      estrellas = rawEstrellas;
    }
  } else if (typeof rawEstrellas === "string" && rawEstrellas.trim() !== "") {
    const parsed = Number(rawEstrellas);
    if (Number.isFinite(parsed)) {
      estrellas = parsed;
    }
  }

  return {
    q,
    categoria,
    estrellas,
  };
}
