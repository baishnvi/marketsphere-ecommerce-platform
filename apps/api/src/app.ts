import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";
import { env } from "./config";
import { requestId } from "./middleware/requestId";
import { errorHandler } from "./middleware/errorHandler";
import { optionalAuth } from "./middleware/auth";
import { prisma } from "./lib/prisma";

import authRoutes from "./modules/auth/routes";
import userRoutes from "./modules/users";
import sellerRoutes from "./modules/sellers";
import categoryRoutes from "./modules/categories";
import productRoutes from "./modules/products";
import inventoryRoutes from "./modules/inventory";
import cartRoutes from "./modules/cart";
import orderRoutes from "./modules/orders";
import paymentRoutes from "./modules/payments";
import returnRoutes from "./modules/returns";
import reviewRoutes from "./modules/reviews";
import discountRoutes from "./modules/discounts";
import shipmentRoutes from "./modules/shipments";
import settlementRoutes from "./modules/settlements";
import adminRoutes from "./modules/admin";

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("combined"));
app.use(requestId);
app.use(rateLimit({ windowMs: 60 * 1000, max: 1000, standardHeaders: true, legacyHeaders: false }));

app.get("/health", (_req, res) => res.json({ status: "ok", service: "api" }));
app.get("/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "not ready" });
  }
});

app.use("/auth", authRoutes);
app.use("/users", userRoutes);
app.use("/sellers", sellerRoutes);
app.use("/categories", categoryRoutes);
app.use("/products", productRoutes);
app.use("/inventory", inventoryRoutes);
app.use("/cart", optionalAuth, cartRoutes);
app.use("/orders", orderRoutes);
app.use("/payments", paymentRoutes);
app.use("/returns", returnRoutes);
app.use("/reviews", reviewRoutes);
app.use("/discounts", discountRoutes);
app.use("/shipments", shipmentRoutes);
app.use("/settlements", settlementRoutes);
app.use("/admin", adminRoutes);

app.use(errorHandler);

export default app;