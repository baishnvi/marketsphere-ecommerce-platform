import { Router } from "express";
import { registerCtrl, loginCtrl, refreshCtrl, logoutCtrl, authValidators } from "./controller";

const r = Router();
r.post("/register", authValidators.register, registerCtrl);
r.post("/login", authValidators.login, loginCtrl);
r.post("/refresh", authValidators.refresh, refreshCtrl);
r.post("/logout", authValidators.refresh, logoutCtrl);
export default r;
