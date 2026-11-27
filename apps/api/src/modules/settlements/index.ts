import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";

const r = Router();

r.get("/", authenticate, authorize("ADMIN", "SELLER"), async (req, res, next) => {
  try {
    const where: any = {};
    if (req.user!.role === "SELLER") {
      const s = await prisma.seller.findUnique({ where: { userId: req.user!.id } });
      if (s) where.sellerId = s.id;
    }
    ok(res, await prisma.settlement.findMany({ where, include: { seller: true } }));
  } catch (e) { next(e); }
});

r.post("/run", authenticate, authorize("ADMIN"), async (req, res, next) => {
  try {
    const sellers = await prisma.seller.findMany();
    const created_ = [];
    for (const s of sellers) {
      const comms = await prisma.commission.findMany({ where: { sellerId: s.id, status: "PENDING" } });
      const amount = comms.reduce((a, c) => a + c.amountPaise, 0);
      if (amount > 0) {
        const sett = await prisma.settlement.create({ data: { sellerId: s.id, periodStart: new Date(Date.now() - 30 * 86400000), periodEnd: new Date(), amountPaise: amount, status: "PENDING" } });
        await prisma.commission.updateMany({ where: { sellerId: s.id, status: "PENDING" }, data: { status: "SETTLED" } });
        created_.push(sett);
      }
    }
    created(res, created_);
  } catch (e) { next(e); }
});

export default r;
