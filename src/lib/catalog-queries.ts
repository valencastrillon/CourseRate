import { infiniteQueryOptions, queryOptions } from "@tanstack/react-query";
import { getCatalog, getCourseComments, getCourseData } from "./catalog.functions";
export const catalogOptions = () =>
  infiniteQueryOptions({
    queryKey: ["catalog"],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getCatalog({ data: { offset: pageParam } }),
    getNextPageParam: (page) => page.nextOffset ?? undefined,
  });
export const commentsOptions = (courseId: string) =>
  infiniteQueryOptions({
    queryKey: ["comments", courseId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => getCourseComments({ data: { courseId, offset: pageParam } }),
    getNextPageParam: (page) =>
      page.nextOffset !== null && page.nextOffset < page.total ? page.nextOffset : undefined,
  });

export const courseOptions = (courseId: string) =>
  queryOptions({
    queryKey: ["course", courseId],
    queryFn: () => getCourseData({ data: { courseId } }),
  });
