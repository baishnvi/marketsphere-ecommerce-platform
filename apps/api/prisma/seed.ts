import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/utils/password";

const prisma = new PrismaClient();

async function main() {
  // warehouses
  const wh = await prisma.warehouse.upsert({ where: { id: "wh-main" }, update: {}, create: { id: "wh-main", name: "Main Warehouse", location: "Mumbai" } });

  // users
  const admin = await prisma.user.upsert({ where: { email: "admin@marketsphere.local" }, update: {}, create: { email: "admin@marketsphere.local", passwordHash: await hashPassword("Admin@123"), name: "Admin", role: "ADMIN" } });
  const sellerUser = await prisma.user.upsert({ where: { email: "seller@marketsphere.local" }, update: {}, create: { email: "seller@marketsphere.local", passwordHash: await hashPassword("Seller@123"), name: "Acme Seller", role: "SELLER" } });
  const customer = await prisma.user.upsert({ where: { email: "customer@marketsphere.local" }, update: {}, create: { email: "customer@marketsphere.local", passwordHash: await hashPassword("Customer@123"), name: "Demo Customer", role: "CUSTOMER" } });

  const seller = await prisma.seller.upsert({ where: { userId: sellerUser.id }, update: { status: "APPROVED" }, create: { userId: sellerUser.id, storeName: "Acme Store", slug: "acme-store", status: "APPROVED", commissionRateBps: 1000 } });

  // categories
  const electronics = await prisma.category.upsert({ where: { slug: "electronics" }, update: {}, create: { name: "Electronics", slug: "electronics" } });
  const fashion = await prisma.category.upsert({ where: { slug: "fashion" }, update: {}, create: { name: "Fashion", slug: "fashion" } });
  const home = await prisma.category.upsert({ where: { slug: "home" }, update: {}, create: { name: "Home", slug: "home" } });

  // products
  const products = [
    { title: "Wireless Headphones", slug: "wireless-headphones", categoryId: electronics.id, price: 299900, stock: 50 },
    { title: "Smart Watch", slug: "smart-watch", categoryId: electronics.id, price: 499900, stock: 30 },
    { title: "Laptop Backpack", slug: "laptop-backpack", categoryId: fashion.id, price: 149900, stock: 100 },
    { title: "Cotton T-Shirt", slug: "cotton-tshirt", categoryId: fashion.id, price: 49900, stock: 200 },
    { title: "Coffee Mug", slug: "coffee-mug", categoryId: home.id, price: 29900, stock: 150 },
    { title: "Desk Lamp", slug: "desk-lamp", categoryId: home.id, price: 89900, stock: 40 },
  ];

  for (const p of products) {
    const prod = await prisma.product.upsert({ where: { slug: p.slug }, update: { imageUrl: `https://picsum.photos/seed/${p.slug}/600/600` }, create: { sellerId: seller.id, categoryId: p.categoryId, title: p.title, slug: p.slug, description: `High quality ${p.title}`, status: "ACTIVE", imageUrl: `https://picsum.photos/seed/${p.slug}/600/600` } });
    const variant = await prisma.productVariant.upsert({ where: { sku: `${p.slug}-default` }, update: {}, create: { productId: prod.id, sku: `${p.slug}-default`, title: "Default", pricePaise: p.price } });
    await prisma.inventory.upsert({ where: { variantId_warehouseId: { variantId: variant.id, warehouseId: wh.id } }, update: { onHand: p.stock }, create: { variantId: variant.id, warehouseId: wh.id, onHand: p.stock, reserved: 0 } });
  }

  // discount
  await prisma.discount.upsert({ where: { code: "WELCOME10" }, update: {}, create: { code: "WELCOME10", type: "PERCENT", value: 1000, minOrderPaise: 0, maxDiscountPaise: 50000, usageLimit: 1000, startsAt: new Date(Date.now() - 86400000), endsAt: new Date(Date.now() + 365 * 86400000) } });

  console.log("Seed complete");
  console.log("Admin:", admin.email, "Admin@123");
  console.log("Seller:", sellerUser.email, "Seller@123");
  console.log("Customer:", customer.email, "Customer@123");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());