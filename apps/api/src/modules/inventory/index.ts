import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound } from "../../lib/errors";

const adjustSchema = z.object({
  variantId: z.string(),
  warehouseId: z.string(),
  delta: z.number().int(),
  reason: z.string().min(1)
});

const r = Router();

r.get("/", authenticate, authorize("ADMIN", "WAREHOUSE", "SELLER"), async (req, res, next) => {
  try {
    const where: any = {};
    if (req.query.variantId) where.variantId = req.query.variantId;
    const items = await prisma.inventory.findMany({ where, include: { variant: true, warehouse: true } });
    ok(res, items);
  } catch (e) { next(e); }
});

r.post("/adjust", authenticate, authorize("ADMIN", "WAREHOUSE"), validate(adjustSchema), async (req, res, next) => {
  try {
    const { variantId, warehouseId, delta, reason } = req.body;
    const inv = await prisma.inventory.upsert({
      where: { variantId_warehouseId: { variantId, warehouseId } },
      create: { variantId, warehouseId, onHand: Math.max(0, delta), reserved: 0 },
      update: {}
    });
    // apply delta via transaction
    const updated = await prisma.$transaction(async (tx) => {
      const current = await tx.inventory.findUnique({ where: { id: inv.id } });
      if (!current) throw notFound();
      const newOnHand = current.onHand + delta;
      if (newOnHand < current.reserved) throw new Error("Cannot reduce below reserved");
      const u = await tx.inventory.update({ where: { id: inv.id }, data: { onHand: newOnHand } });
      await tx.stockLedger.create({ data: { variantId, warehouseId, delta, reason, refType: "ADJUSTMENT" } });
      return u;
    });
    created(res, updated);
  } catch (e) { next(e); }
});

r.get("/warehouses", authenticate, async (_req, res, next) => {
  try { ok(res, await prisma.warehouse.findMany()); }
  catch (e) { next(e); }
});

r.post("/warehouses", authenticate, authorize("ADMIN"), async (req, res, next) => {
  try { created(res, await prisma.warehouse.create({ data: { name: req.body.name, location: req.body.location } })); }
  catch (e) { next(e); }
});

export default r;
