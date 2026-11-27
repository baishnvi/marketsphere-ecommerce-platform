import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";

const r = Router();
const schema = z.object({
  code: z.string().min(3), type: z.enum(["PERCENT", "FIXED", "FREESHIP"]), value: z.number().int().nonnegative(),
  minOrderPaise: z.number().int().default(0), maxDiscountPaise: z.number().int().optional(),
  usageLimit: z.number().int().optional(), startsAt: z.string(), endsAt: z.string()
});

r.get("/", async (_req, res, next) => {
  try { ok(res, await prisma.discount.findMany()); } catch (e) { next(e); }
});

r.post("/", authenticate, authorize("ADMIN"), validate(schema), async (req, res, next) => {
  try {
    const d = await prisma.discount.create({ data: { ...req.body, startsAt: new Date(req.body.startsAt), endsAt: new Date(req.body.endsAt) } });
    created(res, d);
  } catch (e) { next(e); }
});

r.post("/validate", authenticate, async (req, res, next) => {
  try {
    const { code, subtotalPaise } = req.body;
    const d = await prisma.discount.findUnique({ where: { code } });
    if (!d || d.status !== "ACTIVE") return next(new (require("../../lib/errors").badRequest)("Invalid code"));
    const now = new Date();
    if (now < d.startsAt || now > d.endsAt) return next(new (require("../../lib/errors").badRequest)("Expired"));
    if (d.usageLimit && d.usedCount >= d.usageLimit) return next(new (require("../../lib/errors").badRequest)("Usage limit reached"));
    if (subtotalPaise < d.minOrderPaise) return next(new (require("../../lib/errors").badRequest)("Below minimum"));
    ok(res, d);
  } catch (e) { next(e); }
});

export default r;
