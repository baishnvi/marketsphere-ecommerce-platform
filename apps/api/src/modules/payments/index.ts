import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound, conflict, badRequest, forbidden } from "../../lib/errors";
import crypto from "crypto";

const r = Router();

// initiate
r.post("/initiate", authenticate, async (req, res, next) => {
  try {
    const { orderId } = req.body;
    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return next(notFound());
    if (order.userId !== req.user!.id && req.user!.role !== "ADMIN") return next(forbidden());
    let payment = await prisma.payment.findFirst({ where: { orderId, status: "INITIATED" } });
    if (!payment) payment = await prisma.payment.create({ data: { orderId, provider: process.env.PAYMENT_PROVIDER || "mock", amountPaise: order.totalPaise, status: "INITIATED" } });
    created(res, payment);
  } catch (e) { next(e); }
});

// mock capture
r.post("/mock/capture", authenticate, async (req, res, next) => {
  try {
    const { paymentId } = req.body;
    const payment = await prisma.payment.findUnique({ where: { id: paymentId }, include: { order: { include: { items: true } } } });
    if (!payment) return next(notFound());
    if (payment.status === "CAPTURED") return ok(res, payment);
    if (payment.status !== "INITIATED" && payment.status !== "AUTHORIZED") throw conflict("Payment not capturable");

    const updated = await prisma.$transaction(async (tx) => {
      const p = await tx.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED", providerPaymentId: `mock_${payment.id}` } });
      const order = payment.order;
      // transition order to PAID if pending/confirmed
      if (["PENDING", "CONFIRMED"].includes(order.status)) {
        await tx.order.update({ where: { id: order.id }, data: { status: "PAID" } });
        await tx.orderEvent.create({ data: { orderId: order.id, fromStatus: order.status, toStatus: "PAID", actorId: req.user!.id, note: "mock capture" } });
      }
      // commissions
      const bySeller: Record<string, number> = {};
      for (const it of order.items) {
        bySeller[it.sellerId] = (bySeller[it.sellerId] || 0) + it.totalPricePaise;
      }
      for (const [sellerId, amt] of Object.entries(bySeller)) {
        const seller = await tx.seller.findUnique({ where: { id: sellerId } });
        const rate = seller?.commissionRateBps || 1000;
        await tx.commission.create({ data: { orderId: order.id, sellerId, amountPaise: Math.floor(amt * rate / 10000), rateBps: rate, status: "PENDING" } });
      }
      // shipment create
      await tx.shipment.create({ data: { orderId: order.id, provider: "mock", status: "CREATED" } });
      await tx.auditLog.create({ data: { actorId: req.user!.id, action: "PAYMENT_CAPTURED", entityType: "Payment", entityId: p.id } });
      return p;
    });

    ok(res, updated);
  } catch (e) { next(e); }
});

// webhook (provider-agnostic with dedup)
r.post("/webhook", async (req, res, next) => {
  try {
    const providerEventId = (req.headers["x-event-id"] as string) || req.body?.id || crypto.randomUUID();
    const eventType = req.body?.event || req.body?.type || "unknown";
    // dedup
    const existing = await prisma.paymentEvent.findUnique({ where: { providerEventId } });
    if (existing) {
      if (existing.processedAt) return ok(res, { deduplicated: true });
    } else {
      await prisma.paymentEvent.create({ data: { providerEventId, eventType, payload: req.body } });
    }
    // process minimal: if payment captured event, mark
    const pid = req.body?.payload?.payment?.entity?.id || req.body?.paymentId;
    if (pid) {
      const payment = await prisma.payment.findFirst({ where: { providerPaymentId: pid } });
      if (payment && payment.status !== "CAPTURED") {
        await prisma.payment.update({ where: { id: payment.id }, data: { status: "CAPTURED" } });
      }
    }
    await prisma.paymentEvent.update({ where: { providerEventId }, data: { processedAt: new Date() } });
    ok(res, { received: true });
  } catch (e) { next(e); }
});

r.get("/:id", authenticate, async (req, res, next) => {
  try {
    const p = await prisma.payment.findUnique({ where: { id: req.params.id as string } });
    if (!p) return next(notFound());
    ok(res, p);
  } catch (e) { next(e); }
});

export default r;
