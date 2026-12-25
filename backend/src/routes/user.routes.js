import { Router } from "express";
import {
  getMe, updateMe, deleteMe, deleteMyImages, getSettings, updateSettings, getConsent,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT); // every route below needs login
router.route("/me").get(getMe).patch(updateMe).delete(deleteMe);
router.delete("/me/images", deleteMyImages);
router.route("/me/settings").get(getSettings).patch(updateSettings);
router.get("/me/consent", getConsent);
export default router;
