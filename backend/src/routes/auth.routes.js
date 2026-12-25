import { Router } from "express";
import { register, login, adminLogin, logout, refreshToken, changePassword } from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.post("/register", register);
router.post("/login", login);
router.post("/admin/login", adminLogin);
router.post("/refresh-token", refreshToken);
router.post("/logout", verifyJWT, logout);
router.post("/change-password", verifyJWT, changePassword);
export default router;
