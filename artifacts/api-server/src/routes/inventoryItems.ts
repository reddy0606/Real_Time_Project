import { Router, type IRouter } from "express";
import { eq, lte, asc, sql } from "drizzle-orm";
import { db, inventoryItemsTable } from "@workspace/db";
import {
  CreateInventoryItemBody,
  UpdateInventoryItemParams,
  UpdateInventoryItemBody,
  DeleteInventoryItemParams,
  ListInventoryItemsResponse,
  CreateInventoryItemResponse,
  UpdateInventoryItemResponse,
  ListLowStockInventoryItemsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/inventory-items", async (_req, res): Promise<void> => {
  const items = await db
    .select()
    .from(inventoryItemsTable)
    .orderBy(asc(inventoryItemsTable.name));
  res.json(ListInventoryItemsResponse.parse(items));
});

router.get("/inventory-items/low-stock", async (_req, res): Promise<void> => {
  const items = await db
    .select()
    .from(inventoryItemsTable)
    .where(lte(inventoryItemsTable.quantity, sql`${inventoryItemsTable.lowStockThreshold}`))
    .orderBy(asc(inventoryItemsTable.name));
  res.json(ListLowStockInventoryItemsResponse.parse(items));
});

router.post("/inventory-items", async (req, res): Promise<void> => {
  const parsed = CreateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db
    .insert(inventoryItemsTable)
    .values(parsed.data)
    .returning();

  res.status(201).json(CreateInventoryItemResponse.parse(item));
});

router.patch("/inventory-items/:id", async (req, res): Promise<void> => {
  const params = UpdateInventoryItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateInventoryItemBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [item] = await db
    .update(inventoryItemsTable)
    .set(parsed.data)
    .where(eq(inventoryItemsTable.id, params.data.id))
    .returning();

  if (!item) {
    res.status(404).json({ error: "Inventory item not found" });
    return;
  }

  res.json(UpdateInventoryItemResponse.parse(item));
});

router.delete("/inventory-items/:id", async (req, res): Promise<void> => {
  const params = DeleteInventoryItemParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [item] = await db
    .delete(inventoryItemsTable)
    .where(eq(inventoryItemsTable.id, params.data.id))
    .returning();

  if (!item) {
    res.status(404).json({ error: "Inventory item not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
