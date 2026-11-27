import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";

const r = Router();
r.get("/stats", authenticate, authorize("ADMIN"), async (_req, res, next) => {
  try {
    const [users, sellers, products, orders, revenue] = await Promise.all([
      prisma.user.count(),
      prisma.seller.count(),
      prisma.product.count(),
      prisma.order.count(),
      prisma.order.aggregate({ _sum: { totalPaise: true } })
    ]);
    ok(res, { users, sellers, products, orders, revenuePaise: revenue._sum.totalPaise || 0 });
  } catch (e) { next(e); }
});

r.get("/audit", authenticate, authorize("ADMIN", "SUPPORT"), async (_req, res, next) => {
  try { ok(res, await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 })); }
  catch (e) { next(e); }
});

export default r;
