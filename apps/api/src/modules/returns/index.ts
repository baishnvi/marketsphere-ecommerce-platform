import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound, conflict, forbidden } from "../../lib/errors";

const r = Router();

const reqSchema = z.object({ orderId: z.string(), reason: z.string().optional(), items: z.array(z.object({ orderItemId: z.string(), qty: z.number().int().positive(), reason: z.string().optional() })).min(1) });

r.post("/", authenticate, validate(reqSchema), async (req, res, next) => {
  try {
    const { orderId, reason, items } = req.body;
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) return next(notFound());
    if (req.user!.role === "CUSTOMER" && order.userId !== req.user!.id) return next(forbidden());
    if (!["DELIVERED", "PAID", "FULFILLING", "SHIPPED"].includes(order.status)) throw conflict("Order not eligible for return");
    const ret = await prisma.return.create({
      data: { orderId, reason, items: { create: items.map((i: any) => ({ orderItemId: i.orderItemId, qty: i.qty, reason: i.reason })) } },
      include: { items: true }
    });
    created(res, ret);
  } catch (e) { next(e); }
});

r.get("/", authenticate, async (req, res, next) => {
  try {
    const where: any = {};
    if (req.user!.role === "CUSTOMER") {
      const orders = await prisma.order.findMany({ where: { userId: req.user!.id }, select: { id: true } });
      where.orderId = { in: orders.map((o) => o.id) };
    }
    const items = await prisma.return.findMany({ where, include: { items: true, order: true } });
    ok(res, items);
  } catch (e) { next(e); }
});

r.patch("/:id/status", authenticate, authorize("ADMIN", "SUPPORT", "WAREHOUSE"), async (req, res, next) => {
  try {
    const { status } = req.body;
    const ret = await prisma.return.update({ where: { id: req.params.id as string }, data: { status } });
    // if refunded, create refund + restock
    if (status === "REFUNDED") {
      const full: any = await prisma.return.findUnique({ where: { id: ret.id }, include: { items: true, order: { include: { payments: true, items: true } } } });
      if (full) {
        const payment = full.order.payments[0];
        const orderItemsById = new Map(full.order.items.map((oi: any) => [oi.id, oi]));
        if (payment) {
          const amount = full.items.reduce((s: number, i: any) => {
            const oi: any = orderItemsById.get(i.orderItemId);
            return s + (oi ? oi.unitPricePaise * i.qty : 0);
          }, 0);
          await prisma.refund.create({ data: { paymentId: payment.id, returnId: full.id, amountPaise: amount, status: "INITIATED" } });
        }
        // restock
        for (const it of full.items) {
          const oi: any = orderItemsById.get(it.orderItemId);
          if (!oi) continue;
          const inv = await prisma.inventory.findFirst({ where: { variantId: oi.variantId } });
          if (inv) {
            await prisma.inventory.update({ where: { id: inv.id }, data: { onHand: { increment: it.qty } } });
            await prisma.stockLedger.create({ data: { variantId: oi.variantId, warehouseId: inv.warehouseId, delta: it.qty, reason: "RETURN_RESTOCK", refType: "RETURN", refId: full.id } });
          }
        }
      }
    }
    ok(res, ret);
  } catch (e) { next(e); }
});

export default r;
