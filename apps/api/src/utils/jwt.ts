import jwt from "jsonwebtoken";
import { env } from "../config";

export interface JwtPayload { sub: string; role: string; type: "access" | "refresh" }

export function signAccess(userId: string, role: string) {
  return jwt.sign({ sub: userId, role, type: "access" }, env.JWT_ACCESS_SECRET, { expiresIn: env.JWT_ACCESS_TTL } as any);
}
export function signRefresh(userId: string, role: string) {
  return jwt.sign({ sub: userId, role, type: "refresh" }, env.JWT_REFRESH_SECRET, { expiresIn: env.JWT_REFRESH_TTL } as any);
}
export function verifyAccess(token: string): JwtPayload {
  const p = jwt.verify(token, env.JWT_ACCESS_SECRET) as JwtPayload;
  if (p.type !== "access") throw new Error("invalid type");
  return p;
}
export function verifyRefresh(token: string): JwtPayload {
  const p = jwt.verify(token, env.JWT_REFRESH_SECRET) as JwtPayload;
  if (p.type !== "refresh") throw new Error("invalid type");
  return p;
}