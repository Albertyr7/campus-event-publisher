import { sql } from "drizzle-orm";
import { sqliteTable, text } from "drizzle-orm/sqlite-core";

export const events = sqliteTable("events", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  organizer: text("organizer").notNull(),
  category: text("category").notNull(),
  startsAt: text("starts_at").notNull(),
  location: text("location").notNull(),
  status: text("status", { enum: ["draft", "published", "retracted"] })
    .notNull()
    .default("draft"),
  summary: text("summary").notNull(),
  inputJson: text("input_json").notNull(),
  generatedJson: text("generated_json").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
