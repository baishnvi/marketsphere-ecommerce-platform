import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { badRequest, notFound, conflict, forbidden } from "../../lib/errors";

const addrSchema = z.object({
  line1: z.string(), line2: z.string().optional(), city: z.string(), state: z.string(), postalCode: z.string(), country: z.string().default("IN"), phone: z.string().optional()
});

const checkoutSchema = z.object({
  cartId: z.string().optional(),
  sessionId: z.string().optional(),
  shippingAddress: addrSchema,
  billingAddress: addrSchema.optional(),
  discountCode: z.string().optional(),
  idempotencyKey: z.string().optional()
});

const statusTransitions: Record<string, string[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PAID", "CANCELLED"],
  PAID: ["FULFILLING", "CANCELLED", "REFUNDED"],
  FULFILLING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: []
};

function genOrderNumber() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `MS-${y}${m}${day}-${rand}`;
}

async function reserveStock(tx: any, variantId: string, qty: number, cartId?: string, orderId?: string) {
  // find warehouse with enough available, lock row
  const rows: any[] = await tx.$queryRaw`
    SELECT * FROM "Inventory" WHERE "variantId" = ${variantId} AND "onHand" - "reserved" >= ${qty} ORDER BY "onHand" DESC FOR UPDATE`;
  if (!rows.length) throw conflict(`Insufficient stock for variant ${variantId}`);
  const inv = rows[0];
  const updated = await tx.inventory.update({
    where: { id: inv.id },
    data: { reserved: inv.reserved + qty }
  });
  const resv = await tx.reservation.create({
    data: {
      cartId: cartId || null,
      orderId: orderId || null,
      variantId,
      warehouseId: inv.warehouseId,
      qty,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 15 * 60 * 1000)
    }
  });
  return { inventory: updated, reservation: resv, warehouseId: inv.warehouseId };
}

const r = Router();

// checkout
r.post("/checkout", authenticate, validate(checkoutSchema), async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const body = req.body;
    // idempotency
    if (body.idempotencyKey) {
      const existing = await prisma.order.findUnique({ where: { idempotencyKey: body.idempotencyKey } });
      if (existing) return ok(res, existing);
    }
    // find cart
    let cart: any;
    if (body.cartId) cart = await prisma.cart.findUnique({ where: { id: body.cartId }, include: { items: { include: { variant: { include: { product: true } } } } } });
    else {
      const sid = body.sessionId || (req.headers["x-session-id"] as string);
      cart = await prisma.cart.findFirst({ where: { OR: [{ userId, status: "ACTIVE" }, ...(sid ? [{ sessionId: sid, status: "ACTIVE" }] : []) ] }, include: { items: { include: { variant: { include: { product: true } } } } } } as any);
    }
    if (!cart || !cart.items.length) throw badRequest("Cart is empty");

    // group items by variant
    const items = cart.items;

    // validate availability + compute subtotal
    let subtotal = 0;
    for (const ci of items) {
      if (ci.variant.product.status !== "ACTIVE") throw badRequest(`Product not available`);
      subtotal += ci.variant.pricePaise * ci.qty;
    }

    // discount
    let discountPaise = 0;
    let discountCode: string | undefined;
    if (body.discountCode) {
      const d = await prisma.discount.findUnique({ where: { code: body.discountCode } });
      if (!d || d.status !== "ACTIVE") throw badRequest("Invalid discount code");
      const now = new Date();
      if (now < d.startsAt || now > d.endsAt) throw badRequest("Discount not active");
      if (d.usageLimit && d.usedCount >= d.usageLimit) throw badRequest("Discount usage limit reached");
      if (subtotal < d.minOrderPaise) throw badRequest("Order below minimum for discount");
      if (d.type === "PERCENT") {
        discountPaise = Math.floor(subtotal * d.value / 10000);
        if (d.maxDiscountPaise) discountPaise = Math.min(discountPaise, d.maxDiscountPaise);
      } else if (d.type === "FIXED") {
        discountPaise = d.value;
      } else if (d.type === "FREESHIP") {
        discountPaise = 0; // handled in shipping
      }
      discountPaise = Math.min(discountPaise, subtotal);
      discountCode = d.code;
    }

    const shippingPaise = 0; // free shipping baseline; could add rules
    const taxPaise = 0;
    const total = subtotal - discountPaise + shippingPaise + taxPaise;

    // transactional reserve + order create
    const order = await prisma.$transaction(async (tx) => {
      // reserve stock for each item
      for (const ci of items) {
        await reserveStock(tx, ci.variantId, ci.qty, cart.id);
      }

      const o = await tx.order.create({
        data: {
          orderNumber: genOrderNumber(),
          userId,
          status: "PENDING",
          subtotalPaise: subtotal,
          discountPaise,
          shippingPaise,
          taxPaise,
          totalPaise: total,
          currency: "INR",
          shippingAddress: body.shippingAddress,
          billingAddress: body.billingAddress || body.shippingAddress,
          discountCode,
          idempotencyKey: body.idempotencyKey || null,
          items: {
            create: items.map((ci: any) => ({
              variantId: ci.variantId,
              sellerId: ci.variant.product.sellerId,
              qty: ci.qty,
              unitPricePaise: ci.variant.pricePaise,
              totalPricePaise: ci.variant.pricePaise * ci.qty
            }))
          }
        },
        include: { items: true }
      });

      // mark reservations converted
      await tx.reservation.updateMany({
        where: { cartId: cart.id, status: "ACTIVE" },
        data: { status: "CONVERTED", orderId: o.id }
      });

      // discount usage
      if (discountCode) {
        const d = await tx.discount.findUnique({ where: { code: discountCode } });
        if (d) {
          await tx.discount.update({ where: { id: d.id }, data: { usedCount: { increment: 1 } } });
          await tx.discountUsage.create({ data: { discountId: d.id, userId, orderId: o.id } });
        }
      }

      // clear cart
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.cart.update({ where: { id: cart.id }, data: { status: "CONVERTED" } });

      // audit
      await tx.auditLog.create({ data: { actorId: userId, action: "ORDER_CREATED", entityType: "Order", entityId: o.id, payload: { total } } });

      return o;
    });

    // create payment initiated
    const payment = await prisma.payment.create({
      data: { orderId: order.id, provider: process.env.PAYMENT_PROVIDER || "mock", amountPaise: total, status: "INITIATED" }
    });

    created(res, { order, payment });
  } catch (e) { next(e); }
});

// list my orders
r.get("/", authenticate, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user!.id },
      include: { items: { include: { variant: { include: { product: true } } } }, payments: true, shipments: true },
      orderBy: { createdAt: "desc" }
    });
    ok(res, orders);
  } catch (e) { next(e); }
});

r.get("/:id", authenticate, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id as string },
      include: { items: { include: { variant: { include: { product: true } } } }, events: true, payments: true, shipments: true, returns: true }
    });
    if (!order) return next(notFound());
    if (req.user!.role === "CUSTOMER" && order.userId !== req.user!.id) return next(forbidden());
    ok(res, order);
  } catch (e) { next(e); }
});

// status transition
r.patch("/:id/status", authenticate, authorize("ADMIN", "SELLER", "WAREHOUSE", "SUPPORT"), async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const order = await prisma.order.findUnique({ where: { id: req.params.id as string } });
    if (!order) return next(notFound());
    const allowed = statusTransitions[order.status] || [];
    if (!allowed.includes(status)) throw conflict(`Cannot transition ${order.status} -> ${status}`);
    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({ where: { id: order.id }, data: { status } });
      await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: order.status, toStatus: status, actorId: req.user!.id, note } });
      return o;
    });
    ok(res, updated);
  } catch (e) { next(e); }
});

// cancel
r.post("/:id/cancel", authenticate, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.params.id as string } });
    if (!order) return next(notFound());
    if (req.user!.role === "CUSTOMER" && order.userId !== req.user!.id) return next(forbidden());
    if (!["PENDING", "CONFIRMED"].includes(order.status)) throw conflict("Order cannot be cancelled");
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
      await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: order.status, toStatus: "CANCELLED", actorId: req.user!.id, note: req.body?.reason } });
      // release reservations
      const resvs = await tx.reservation.findMany({ where: { orderId: order.id, status: "CONVERTED" } });
      for (const rv of resvs) {
        await tx.inventory.updateMany({ where: { variantId: rv.variantId, warehouseId: rv.warehouseId }, data: { reserved: { decrement: rv.qty } } });
        await tx.reservation.update({ where: { id: rv.id }, data: { status: "RELEASED" } });
        await tx.stockLedger.create({ data: { variantId: rv.variantId, warehouseId: rv.warehouseId, delta: 0, reason: "ORDER_CANCELLED_RELEASE", refType: "ORDER", refId: order.id } });
      }
    });
    ok(res, { cancelled: true });
  } catch (e) { next(e); }
});

export default r;
