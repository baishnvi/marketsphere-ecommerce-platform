import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound, forbidden } from "../../lib/errors";

const updateSchema = z.object({ storeName: z.string().optional(), description: z.string().optional() });

const r = Router();

// admin: list sellers
r.get("/", authenticate, authorize("ADMIN"), async (_req, res, next) => {
  try { ok(res, await prisma.seller.findMany({ include: { user: { select: { email: true, name: true } } } })); }
  catch (e) { next(e); }
});

// seller: own profile
r.get("/me", authenticate, authorize("SELLER"), async (req, res, next) => {
  try {
    const s = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
    if (!s) return next(notFound());
    ok(res, s);
  } catch (e) { next(e); }
});

r.patch("/me", authenticate, authorize("SELLER"), validate(updateSchema), async (req, res, next) => {
  try {
    const s = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
    if (!s) return next(notFound());
    const updated = await prisma.seller.update({ where: { id: s.id }, data: req.body });
    ok(res, updated);
  } catch (e) { next(e); }
});

// admin approve/suspend
r.patch("/:id/status", authenticate, authorize("ADMIN"), async (req, res, next) => {
  try {
    const { status } = req.body;
    const s = await prisma.seller.update({ where: { id: req.params.id as string }, data: { status } });
    ok(res, s);
  } catch (e) { next(e); }
});

export default r;
