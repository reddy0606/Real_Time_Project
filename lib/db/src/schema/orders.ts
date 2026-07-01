import { pgTable, text, uuid, numeric, jsonb, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export type OrderStatus = "pending" | "preparing" | "ready" | "completed" | "cancelled";

export type OrderLineItem = {
  menuItemId: string;
  name: string;
  quantity: number;
  price: number;
  notes?: string;
};

export const ordersTable = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerName: text("customer_name"),
  tableNumber: text("table_number"),
  status: text("status").$type<OrderStatus>().notNull().default("pending"),
  items: jsonb("items").$type<OrderLineItem[]>().notNull().default([]),
  total: numeric("total", { mode: "number" }).notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderRow = typeof ordersTable.$inferSelect;
