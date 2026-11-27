import { Router } from "express";
import { prisma } from "../../lib/prisma";
import { ok, created } from "../../lib/response";
import { authenticate, authorize } from "../../middleware/auth";
import { validate } from "../../middleware/validate";
import { z } from "zod";
import { notFound, forbidden } from "../../lib/errors";

const variantSchema = z.object({
  sku: z.string().min(1),
  title: z.string().min(1),
  pricePaise: z.number().int().positive(),
  compareAtPaise: z.number().int().positive().optional(),
  attributes: z.record(z.any()).optional(),
  weightGrams: z.number().int().positive().optional()
});

const productSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  variants: z.array(variantSchema).min(1)
});

const updateSchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  categoryId: z.string().optional(),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).optional()
});

async function sellerForUser(userId: string) {
  return prisma.seller.findUnique({ where: { userId } });
}

const r = Router();

// public list
r.get("/", async (req, res, next) => {
  try {
    const { q, category, seller, minPrice, maxPrice, page = "1", limit = "20" } = req.query as any;
    const where: any = { status: "ACTIVE" };
    if (q) where.title = { contains: q, mode: "insensitive" };
    if (category) where.categoryId = category;
    if (seller) where.sellerId = seller;
    const skip = (Number(page) - 1) * Number(limit);
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { variants: true, seller: { select: { storeName: true, slug: true } }, category: true },
        skip, take: Number(limit), orderBy: { createdAt: "desc" }
      }),
      prisma.product.count({ where })
    ]);
    // price filter post (variants)
    let filtered = items;
    if (minPrice || maxPrice) {
      filtered = items.filter((p) => p.variants.some((v) => {
        if (minPrice && v.pricePaise < Number(minPrice)) return false;
        if (maxPrice && v.pricePaise > Number(maxPrice)) return false;
        return true;
      }));
    }
    ok(res, { items: filtered, total, page: Number(page), limit: Number(limit) });
  } catch (e) { next(e); }
});

r.get("/:slugOrId", async (req, res, next) => {
  try {
    const key = req.params.slugOrId as string;
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: key }, { slug: key }] },
      include: { variants: true, seller: { select: { storeName: true, slug: true, status: true } }, category: true, reviews: { where: { status: "PUBLISHED" } } }
    });
    if (!product) return next(notFound());
    ok(res, product);
  } catch (e) { next(e); }
});

// seller create product
r.post("/", authenticate, authorize("SELLER"), validate(productSchema), async (req, res, next) => {
  try {
    const seller = await sellerForUser(req.user!.id);
    if (!seller || seller.status !== "APPROVED") return next(forbidden("Seller not approved"));
    const { variants, ...data } = req.body;
    const product = await prisma.product.create({
      data: {
        ...data,
        sellerId: seller.id,
        variants: { create: variants }
      },
      include: { variants: true }
    });
    created(res, product);
  } catch (e) { next(e); }
});

r.patch("/:id", authenticate, authorize("SELLER", "ADMIN"), validate(updateSchema), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id as string }, include: { seller: true } });
    if (!product) return next(notFound());
    if (req.user!.role === "SELLER" && product.seller.userId !== req.user!.id) return next(forbidden());
    const updated = await prisma.product.update({ where: { id: req.params.id as string }, data: req.body, include: { variants: true } });
    ok(res, updated);
  } catch (e) { next(e); }
});

r.delete("/:id", authenticate, authorize("SELLER", "ADMIN"), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id as string }, include: { seller: true } });
    if (!product) return next(notFound());
    if (req.user!.role === "SELLER" && product.seller.userId !== req.user!.id) return next(forbidden());
    await prisma.product.update({ where: { id: req.params.id as string }, data: { status: "ARCHIVED" } });
    ok(res, { message: "archived" });
  } catch (e) { next(e); }
});

// variants add
r.post("/:id/variants", authenticate, authorize("SELLER", "ADMIN"), validate(variantSchema), async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id as string }, include: { seller: true } });
    if (!product) return next(notFound());
    if (req.user!.role === "SELLER" && product.seller.userId !== req.user!.id) return next(forbidden());
    const v = await prisma.productVariant.create({ data: { ...req.body, productId: product.id } });
    created(res, v);
  } catch (e) { next(e); }
});

export default r;
