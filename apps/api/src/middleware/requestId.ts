import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import { env } from "../config";

export function requestId(req: Request, res: Response, next: NextFunction) {
  const id = (req.headers[env.REQUEST_ID_HEADER] as string) || randomUUID();
  (req as any).requestId = id;
  res.setHeader("x-request-id", id);
  next();
}