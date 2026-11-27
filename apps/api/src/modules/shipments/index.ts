import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";

const r = Router();
const statusSchema = z.object({ status: z.enum(["CREATED", "PICKED_UP", "IN_TRANSIT", "DELIVERED", "FAILED", "RETURNED"]), trackingNumber: z.string().optional() });

r.get("/", authenticate, async (req, res, next) => {
  try {
    const where: any = {};
    if (req.query.orderId) where.orderId = req.query.orderId;
    ok(res, await prisma.shipment.findMany({ where, include: { order: true } }));
  } catch (e) { next(e); }
});

r.patch("/:id", authenticate, authorize("ADMIN", "WAREHOUSE", "SUPPORT"), validate(statusSchema), async (req, res, next) => {
  try {
    const s = await prisma.shipment.update({ where: { id: req.params.id as string }, data: req.body });
    if (req.body.status === "DELIVERED") {
      const sh = await prisma.shipment.findUnique({ where: { id: s.id } });
      if (sh) await prisma.order.update({ where: { id: sh.orderId }, data: { status: "DELIVERED" } }).catch(() => {});
    }
    ok(res, s);
  } catch (e) { next(e); }
});

export default r;
