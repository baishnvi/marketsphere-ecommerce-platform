import { prisma } from "../../lib/prisma";
import { hashPassword, verifyPassword } from "../../utils/password";
import { signAccess, signRefresh, verifyRefresh } from "../../utils/jwt";
import { badRequest, unauthorized, conflict } from "../../lib/errors";
import { randomBytes, createHash } from "crypto";

function hashToken(t: string) { return createHash("sha256").update(t).digest("hex"); }

export async function register(input: { email: string; password: string; name: string; role: "CUSTOMER" | "SELLER"; storeName?: string }) {
  const exists = await prisma.user.findUnique({ where: { email: input.email } });
  if (exists) throw conflict("Email already registered");
  const passwordHash = await hashPassword(input.password);
  const user = await prisma.user.create({
    data: { email: input.email, passwordHash, name: input.name, role: input.role }
  });
  if (input.role === "SELLER") {
    const slug = (input.storeName || input.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") + "-" + user.id.slice(0, 6);
    await prisma.seller.create({
      data: { userId: user.id, storeName: input.storeName || `${input.name}'s Store`, slug, status: "PENDING" }
    });
  }
  return issueTokens(user.id, user.role);
}

export async function login(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw unauthorized("Invalid credentials");
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) throw unauthorized("Invalid credentials");
  return issueTokens(user.id, user.role);
}

async function issueTokens(userId: string, role: string) {
  const accessToken = signAccess(userId, role);
  const refreshToken = signRefresh(userId, role);
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
  return { accessToken, refreshToken, user: { id: userId, role } };
}

export async function refresh(refreshToken: string) {
  let payload;
  try { payload = verifyRefresh(refreshToken); } catch { throw unauthorized("Invalid refresh token"); }
  const tokenHash = hashToken(refreshToken);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) throw unauthorized("Refresh token revoked or expired");
  // rotate
  await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
  return issueTokens(payload.sub, payload.role);
}

export async function logout(refreshToken: string) {
  const tokenHash = hashToken(refreshToken);
  await prisma.refreshToken.updateMany({ where: { tokenHash }, data: { revokedAt: new Date() } });
}
