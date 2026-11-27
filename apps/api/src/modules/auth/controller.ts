import { Request, Response, NextFunction } from "express";
import { register, login, refresh, logout } from "./service";
import { registerSchema, loginSchema, refreshSchema } from "./schemas";
import { created, ok } from "../../lib/response";
import { validate } from "../../middleware/validate";

export const registerCtrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await register(data);
    created(res, result);
  } catch (e) { next(e); }
};
export const loginCtrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await login(data.email, data.password);
    ok(res, result);
  } catch (e) { next(e); }
};
export const refreshCtrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = refreshSchema.parse(req.body);
    const result = await refresh(data.refreshToken);
    ok(res, result);
  } catch (e) { next(e); }
};
export const logoutCtrl = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = refreshSchema.parse(req.body);
    await logout(data.refreshToken);
    ok(res, { message: "logged out" });
  } catch (e) { next(e); }
};

export const authValidators = { register: validate(registerSchema), login: validate(loginSchema), refresh: validate(refreshSchema) };
