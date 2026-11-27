import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/utils/password";
import { resetDb } from "./setup";

async function seedOneItem() {
  const wh = await prisma.warehouse.create({ data: { name: "W", location: "X" } });
  const sellerUser = await prisma.user.create({ data: { email: "s@x.com", passwordHash: await hashPassword("pw"), name: "Seller", role: "SELLER" } });
  const seller = await prisma.seller.create({ data: { userId: sellerUser.id, storeName: "S", slug: "s", status: "APPROVED" } });
  const product = await prisma.product.create({ data: { sellerId: seller.id, title: "P", slug: "p", status: "ACTIVE" } });
  const variant = await prisma.productVariant.create({ data: { productId: product.id, sku: "sku1", title: "v", pricePaise: 10000 } });
  await prisma.inventory.create({ data: { variantId: variant.id, warehouseId: wh.id, onHand: 1, reserved: 0 } });
  const c1 = await prisma.user.create({ data: { email: "c1@x.com", passwordHash: await hashPassword("pw"), name: "Cust1", role: "CUSTOMER" } });
  const c2 = await prisma.user.create({ data: { email: "c2@x.com", passwordHash: await hashPassword("pw"), name: "Cust2", role: "CUSTOMER" } });
  return { variant, c1, c2 };
}

describe("checkout oversell protection", () => {
  let variantId: string;
  let token1: string;
  let token2: string;

  beforeAll(async () => {
    await resetDb();
    const { variant, c1, c2 } = await seedOneItem();
    variantId = variant.id;
    const l1 = await request(app).post("/auth/login").send({ email: "c1@x.com", password: "pw" });
    const l2 = await request(app).post("/auth/login").send({ email: "c2@x.com", password: "pw" });
    token1 = l1.body.data.accessToken;
    token2 = l2.body.data.accessToken;
  });

  it("allows first checkout and blocks second (oversell)", async () => {
    const a1 = await request(app).post("/cart/items").set("Authorization", `Bearer ${token1}`).send({ variantId, qty: 1 });
    const a2 = await request(app).post("/cart/items").set("Authorization", `Bearer ${token2}`).send({ variantId, qty: 1 });

    const addr = { line1: "x", city: "Mumbai", state: "MH", postalCode: "400001", country: "IN" };
    const [r1, r2] = await Promise.all([
      request(app).post("/orders/checkout").set("Authorization", `Bearer ${token1}`).send({ shippingAddress: addr, idempotencyKey: "k1" }),
      request(app).post("/orders/checkout").set("Authorization", `Bearer ${token2}`).send({ shippingAddress: addr, idempotencyKey: "k2" })
    ]);
    // verified: one 201, one 409
    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toContain(201);
    expect(statuses).toContain(409);
  });
});