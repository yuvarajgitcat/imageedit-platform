import { Router } from "express";
import { listPresets, createPreset, updatePreset, deletePreset } from "../controllers/preset.controller.js";
import { verifyJWT, validateObjectIdParam } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.param("id", validateObjectIdParam);
router.route("/").get(listPresets).post(createPreset);
router.route("/:id").patch(updatePreset).delete(deletePreset);
export default router;
