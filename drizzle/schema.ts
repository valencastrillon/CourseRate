import {
  pgTable,
  text,
  boolean,
  doublePrecision,
  timestamp,
  uuid,
  integer,
} from "drizzle-orm/pg-core";

export const courses = pgTable("courses", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  platform: text("platform").notNull(),
  instructor: text("instructor").notNull(),
  category: text("category").notNull(),
  rating: doublePrecision("rating").notNull(),
  status: text("status").notNull(),
  pros: text("pros").notNull(),
  cons: text("cons").notNull(),
  verdict: text("verdict").notNull(),
  url: text("url").notNull().default(""),
  is_example: boolean("is_example").notNull().default(false),
  example_rating: doublePrecision("example_rating"),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const courseComments = pgTable("course_comments", {
  id: uuid("id").defaultRandom().primaryKey(),
  course_id: text("course_id")
    .notNull()
    .references(() => courses.id, { onDelete: "cascade" }),
  author: text("author").notNull(),
  comment: text("comment").notNull(),
  is_example: boolean("is_example").notNull().default(false),
  created_at: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const signInAttempts = pgTable("sign_in_attempts", {
  key: text("key").primaryKey(),
  attempts: integer("attempts").notNull().default(0),
  window_start: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});
