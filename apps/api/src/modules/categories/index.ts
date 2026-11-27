import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";

const createSchema = z.object({ name: z.string().min(1), slug: z.string().min(1), parentId: z.string().optional() });

const r = Router();
r.get("/", async (_req, res, next) => {
  try {
    const cats = await prisma.category.findMany({ include: { children: true } });
    ok(res, cats);
  } catch (e) { next(e); }
});
r.post("/", authenticate, authorize("ADMIN"), validate(createSchema), async (req, res, next) => {
  try {
    const c = await prisma.category.create({ data: req.body });
    created(res, c);
  } catch (e) { next(e); }
});
export default r;
