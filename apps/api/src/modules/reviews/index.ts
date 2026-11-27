import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound, conflict, forbidden } from "../../lib/errors";

const r = Router();

const createSchema = z.object({ productId: z.string(), rating: z.number().int().min(1).max(5), title: z.string().optional(), body: z.string().optional() });

r.get("/product/:productId", async (req, res, next) => {
  try { ok(res, await prisma.review.findMany({ where: { productId: req.params.productId as string, status: "PUBLISHED" }, include: { user: { select: { name: true } } } })); }
  catch (e) { next(e); }
});

r.post("/", authenticate, validate(createSchema), async (req, res, next) => {
  try {
    const { productId, rating, title, body } = req.body;
    // verify purchase
    const bought = await prisma.orderItem.findFirst({ where: { variant: { productId }, order: { userId: req.user!.id, status: { in: ["PAID", "DELIVERED", "FULFILLING", "SHIPPED"] } } } });
    if (!bought && req.user!.role !== "ADMIN") throw forbidden("You must purchase before reviewing");
    const existing = await prisma.review.findUnique({ where: { productId_userId: { productId, userId: req.user!.id } } });
    if (existing) throw conflict("Already reviewed");
    const review = await prisma.review.create({ data: { productId, userId: req.user!.id, rating, title, body } });
    created(res, review);
  } catch (e) { next(e); }
});

r.delete("/:id", authenticate, authorize("ADMIN"), async (req, res, next) => {
  try { await prisma.review.delete({ where: { id: req.params.id as string } }); ok(res, { deleted: true }); }
  catch (e) { next(e); }
});

export default r;
