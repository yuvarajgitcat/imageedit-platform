import { Router } from "express";
import {
  createProject, listProjects, getProject, getProjectImage, updateProject, deleteProject,
} from "../controllers/project.controller.js";
import { addStep, listSteps, clearSteps } from "../controllers/history.controller.js";
import { verifyJWT, validateObjectIdParam } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(verifyJWT);
router.param("id", validateObjectIdParam);

router.route("/").get(listProjects).post(createProject);
router.route("/:id").get(getProject).patch(updateProject).delete(deleteProject);
router.get("/:id/image", getProjectImage);
router.route("/:id/history").get(listSteps).post(addStep).delete(clearSteps);
export default router;
