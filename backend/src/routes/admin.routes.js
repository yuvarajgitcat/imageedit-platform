import { Router } from "express";
import { listUsers, getStats, listFeedback } from "../controllers/admin.controller.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT, verifyAdmin); // login + admin role, for every route here
router.get("/users", listUsers);
router.get("/stats", getStats);
router.get("/feedback", listFeedback);
export default router;
