import dotenv from "dotenv";
dotenv.config();
import { prisma } from "../src/lib/prisma";

beforeAll(async () => {
  // ensure db reachable
  await prisma.$connect();
});

afterAll(async () => {
  await prisma.$disconnect();
});

// simple cleanup helper exported
export async function resetDb() {
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE "CartItem","Cart","Reservation","OrderItem","OrderEvent","Order","PaymentEvent","Payment","Shipment","ReturnItem","Return","Refund","Review","DiscountUsage","Commission","Settlement","StockLedger","Inventory","ProductVariant","Product","Category","Seller","RefreshToken","AuditLog","OutboxEvent","User","Warehouse","Discount" CASCADE;`);
}