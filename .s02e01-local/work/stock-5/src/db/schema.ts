import { date, pgTable, text, unique } from "drizzle-orm/pg-core";

export const reorderJobs = pgTable("reorder_jobs", {
  sku: text("sku").notNull(),
  night: date("night").notNull(),
  status: text("status", { enum: ["queued", "running", "done"] }).notNull().default("queued"),
}, (table) => [
  unique("reorder_jobs_sku_night_key").on(table.sku, table.night),
]);
