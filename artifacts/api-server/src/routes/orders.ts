import { Router, type IRouter } from "express";
import { and, asc, eq, ne, sql } from "drizzle-orm";
import { db, inventoryItemsTable, menuItemsTable, ordersTable } from "@workspace/db";
import type { OrderLineItem } from "@workspace/db";
import {
  CreateOrderBody,
  ListOrdersQueryParams,
  GetOrderParams,
  UpdateOrderStatusParams,
  UpdateOrderStatusBody,
  ListOrdersResponse,
  ListActiveOrdersResponse,
  CreateOrderResponse,
  GetOrderResponse,
  UpdateOrderStatusResponse,
} from "@workspace/api-zod";
import { computeOrderTotal } from "../lib/orderTotals";

const router: IRouter = Router();

router.get("/orders", async (req, res): Promise<void> => {
  const query = ListOrdersQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const orders = query.data.status
    ? await db
        .select()
        .from(ordersTable)
        .where(eq(ordersTable.status, query.data.status))
        .orderBy(asc(ordersTable.createdAt))
    : await db.select().from(ordersTable).orderBy(asc(ordersTable.createdAt));

  res.json(ListOrdersResponse.parse(orders));
});

router.get("/orders/active", async (_req, res): Promise<void> => {
  const orders = await db
    .select()
    .from(ordersTable)
    .where(
      and(ne(ordersTable.status, "completed"), ne(ordersTable.status, "cancelled")),
    )
    .orderBy(asc(ordersTable.createdAt));

  res.json(ListActiveOrdersResponse.parse(orders));
});

router.post("/orders", async (req, res): Promise<void> => {
  const parsed = CreateOrderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  if (parsed.data.items.length === 0) {
    res.status(400).json({ error: "Order must contain at least one item" });
    return;
  }

  const menuItemIds = [...new Set(parsed.data.items.map((item) => item.menuItemId))];
  const menuItems = await db
    .select()
    .from(menuItemsTable)
    .where(sql`${menuItemsTable.id} = ANY(${menuItemIds})`);

  const menuItemsById = new Map(menuItems.map((item) => [item.id, item]));

  for (const line of parsed.data.items) {
    if (!menuItemsById.has(line.menuItemId)) {
      res.status(400).json({ error: `Unknown menu item: ${line.menuItemId}` });
      return;
    }
  }

  const lineItems: OrderLineItem[] = parsed.data.items.map((line) => {
    const menuItem = menuItemsById.get(line.menuItemId)!;
    return {
      menuItemId: menuItem.id,
      name: menuItem.name,
      quantity: line.quantity,
      price: menuItem.price,
      ...(line.notes != null ? { notes: line.notes } : {}),
    };
  });

  const total = computeOrderTotal(lineItems);

  const order = await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(ordersTable)
      .values({
        ...(parsed.data.customerName != null ? { customerName: parsed.data.customerName } : {}),
        ...(parsed.data.tableNumber != null ? { tableNumber: parsed.data.tableNumber } : {}),
        status: "pending",
        items: lineItems,
        total,
      })
      .returning();

    const consumption = new Map<string, number>();
    for (const line of parsed.data.items) {
      const menuItem = menuItemsById.get(line.menuItemId)!;
      for (const recipeLine of menuItem.recipe) {
        const current = consumption.get(recipeLine.inventoryItemId) ?? 0;
        consumption.set(
          recipeLine.inventoryItemId,
          current + recipeLine.quantityUsed * line.quantity,
        );
      }
    }

    for (const [inventoryItemId, quantityUsed] of consumption) {
      await tx
        .update(inventoryItemsTable)
        .set({ quantity: sql`${inventoryItemsTable.quantity} - ${quantityUsed}` })
        .where(eq(inventoryItemsTable.id, inventoryItemId));
    }

    return created;
  });

  res.status(201).json(CreateOrderResponse.parse(order));
});

router.get("/orders/:id", async (req, res): Promise<void> => {
  const params = GetOrderParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [order] = await db
    .select()
    .from(ordersTable)
    .where(eq(ordersTable.id, params.data.id));

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(GetOrderResponse.parse(order));
});

router.patch("/orders/:id/status", async (req, res): Promise<void> => {
  const params = UpdateOrderStatusParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateOrderStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [order] = await db
    .update(ordersTable)
    .set({ status: parsed.data.status })
    .where(eq(ordersTable.id, params.data.id))
    .returning();

  if (!order) {
    res.status(404).json({ error: "Order not found" });
    return;
  }

  res.json(UpdateOrderStatusResponse.parse(order));
});

export default router;
