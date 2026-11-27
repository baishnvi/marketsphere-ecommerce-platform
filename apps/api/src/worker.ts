import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";

async function releaseExpired() {
  const expired = await prisma.reservation.findMany({ where: { status: "ACTIVE", expiresAt: { lt: new Date() } } });
  for (const r of expired) {
    await prisma.$transaction(async (tx) => {
      await tx.inventory.updateMany({ where: { variantId: r.variantId, warehouseId: r.warehouseId }, data: { reserved: { decrement: r.qty } } });
      await tx.reservation.update({ where: { id: r.id }, data: { status: "EXPIRED" } });
      await tx.stockLedger.create({ data: { variantId: r.variantId, warehouseId: r.warehouseId, delta: 0, reason: "RESERVATION_EXPIRED", refType: "RESERVATION", refId: r.id } });
    });
  }
  if (expired.length) logger.info(`Released ${expired.length} expired reservations`);
}

setInterval(releaseExpired, 60 * 1000);
releaseExpired().catch((e) => logger.error(e));
logger.info("Worker started");
// keep alive
setInterval(() => {}, 1 << 30);