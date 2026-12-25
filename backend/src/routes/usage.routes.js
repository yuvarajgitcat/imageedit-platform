import { Router } from "express";
import { trackTool, trackImage } from "../controllers/usage.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.post("/", trackTool);
router.post("/image-processed", trackImage);
export default router;
