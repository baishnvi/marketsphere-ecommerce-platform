import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok } from "../../lib/response";
import { authenticate } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";

const r = Router();
r.get("/me", authenticate, async (req, res, next) => {
  try {
    const u = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { id: true, email: true, name: true, role: true, phone: true, createdAt: true } });
    ok(res, u);
  } catch (e) { next(e); }
});
r.patch("/me", authenticate, validate(z.object({ name: z.string().optional(), phone: z.string().optional() })), async (req, res, next) => {
  try {
    const u = await prisma.user.update({ where: { id: req.user!.id }, data: req.body });
    ok(res, { id: u.id, email: u.email, name: u.name, role: u.role, phone: u.phone });
  } catch (e) { next(e); }
});
export default r;
