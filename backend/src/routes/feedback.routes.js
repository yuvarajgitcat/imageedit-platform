import { Router } from "express";
import { createFeedback } from "../controllers/feedback.controller.js";
import { optionalAuth } from "../middlewares/auth.middleware.js";

const router = Router();
router.post("/", optionalAuth, createFeedback);
export default router;
