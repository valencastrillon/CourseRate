import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
export function publicClient() {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

import type { Course } from "./courses";
export function mapCourse(row: Database["public"]["Tables"]["courses"]["Row"]): Course {
  return {
    id: row.id,
    title: row.title,
    platform: row.platform,
    instructor: row.instructor,
    category: row.category as Course["category"],
    rating: row.rating ?? row.example_rating ?? 0,
    reviewCount: 0,
    distribution: [],
    metrics: { content: 0, updated: 0, value: 0 },
    verdict: row.verdict,
    url: row.url,
    duration: row.duration,
    level: row.level as Course["level"],
    price: row.price as Course["price"],
    practical: row.practical,
    monogram: row.title.slice(0, 2),
    accent: "violet",
    isExample: row.is_example,
    ownerPros: row.pros,
    ownerCons: row.cons,
    ownerStatus: row.status as NonNullable<Course["ownerStatus"]>,
  };
}
