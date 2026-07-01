import { Router, type IRouter } from "express";
import { and, gte, lte, ne, sql } from "drizzle-orm";
import { db, inventoryItemsTable, ordersTable } from "@workspace/db";
import { GetDashboardSummaryResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  const todayOrders = await db
    .select()
    .from(ordersTable)
    .where(
      and(gte(ordersTable.createdAt, startOfToday), ne(ordersTable.status, "cancelled")),
    );

  const activeOrders = await db
    .select({ id: ordersTable.id })
    .from(ordersTable)
    .where(and(ne(ordersTable.status, "completed"), ne(ordersTable.status, "cancelled")));

  const lowStockItems = await db
    .select({ id: inventoryItemsTable.id })
    .from(inventoryItemsTable)
    .where(lte(inventoryItemsTable.quantity, sql`${inventoryItemsTable.lowStockThreshold}`));

  const todayRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);

  const salesByMenuItem = new Map<string, { name: string; quantitySold: number }>();
  for (const order of todayOrders) {
    for (const line of order.items) {
      const existing = salesByMenuItem.get(line.menuItemId);
      if (existing) {
        existing.quantitySold += line.quantity;
      } else {
        salesByMenuItem.set(line.menuItemId, {
          name: line.name,
          quantitySold: line.quantity,
        });
      }
    }
  }

  const topMenuItems = [...salesByMenuItem.entries()]
    .map(([menuItemId, value]) => ({ menuItemId, ...value }))
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, 5);

  const summary = {
    todayRevenue,
    todayOrderCount: todayOrders.length,
    activeOrderCount: activeOrders.length,
    lowStockCount: lowStockItems.length,
    topMenuItems,
  };

  res.json(GetDashboardSummaryResponse.parse(summary));
});

export default router;
