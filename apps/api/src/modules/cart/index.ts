import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { badRequest, notFound } from "../../lib/errors";

const addSchema = z.object({ variantId: z.string(), qty: z.number().int().positive() });
const updateSchema = z.object({ qty: z.number().int().nonnegative() });

async function getOrCreateCart(req: any) {
  const userId = req.user?.id;
  const sessionId = (req.headers["x-session-id"] as string) || req.body?.sessionId;
  if (userId) {
    let cart = await prisma.cart.findFirst({ where: { userId, status: "ACTIVE" } });
    if (!cart) cart = await prisma.cart.create({ data: { userId, status: "ACTIVE" } });
    return cart;
  }
  if (sessionId) {
    let cart = await prisma.cart.findFirst({ where: { sessionId, status: "ACTIVE" } });
    if (!cart) cart = await prisma.cart.create({ data: { sessionId, status: "ACTIVE" } });
    return cart;
  }
  // create anonymous
  const sid = `anon_${Date.now()}_${Math.random().toString(36).slice(2)}`;
  return prisma.cart.create({ data: { sessionId: sid, status: "ACTIVE" } });
}

const r = Router();

r.get("/", async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.headers["x-session-id"] as string;
    const cart = await prisma.cart.findFirst({
      where: userId ? { userId, status: "ACTIVE" } : sessionId ? { sessionId, status: "ACTIVE" } : { id: "__none__" },
      include: { items: { include: { variant: { include: { product: true } } } } }
    });
    ok(res, cart || null);
  } catch (e) { next(e); }
});

r.post("/items", validate(addSchema), async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req);
    const { variantId, qty } = req.body;
    const existing = await prisma.cartItem.findUnique({ where: { cartId_variantId: { cartId: cart.id, variantId } } });
    if (existing) {
      const updated = await prisma.cartItem.update({ where: { id: existing.id }, data: { qty: existing.qty + qty } });
      return ok(res, { cartId: cart.id, item: updated, sessionId: cart.sessionId });
    }
    const item = await prisma.cartItem.create({ data: { cartId: cart.id, variantId, qty } });
    created(res, { cartId: cart.id, item, sessionId: cart.sessionId });
  } catch (e) { next(e); }
});

r.patch("/items/:itemId", validate(updateSchema), async (req, res, next) => {
  try {
    const { qty } = req.body;
    if (qty === 0) {
      await prisma.cartItem.delete({ where: { id: req.params.itemId as string } });
      return ok(res, { removed: true });
    }
    const item = await prisma.cartItem.update({ where: { id: req.params.itemId as string }, data: { qty } });
    ok(res, item);
  } catch (e) { next(e); }
});

r.delete("/items/:itemId", async (req, res, next) => {
  try {
    await prisma.cartItem.delete({ where: { id: req.params.itemId as string } });
    ok(res, { removed: true });
  } catch (e) { next(e); }
});

r.delete("/", async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const sessionId = req.headers["x-session-id"] as string;
    const cart = await prisma.cart.findFirst({ where: userId ? { userId, status: "ACTIVE" } : { sessionId, status: "ACTIVE" } });
    if (cart) await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    ok(res, { cleared: true });
  } catch (e) { next(e); }
});

export default r;
