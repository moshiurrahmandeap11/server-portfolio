import { Router } from "express";
import { upload } from "../../config/cloudinary.js";
import { requireAdmin } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { projectController } from "./project.controller.js";
import { createProjectSchema, updateProjectSchema } from "./project.validation.js";

const router = Router();

const projectUpload = upload.fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "screenshots", maxCount: 10 },
  { name: "video", maxCount: 1 },
  { name: "files", maxCount: 5 },
]);

router.get("/", projectController.getAllProjects);
router.get("/:slug", projectController.getProjectBySlug);
router.post("/", requireAdmin, projectUpload, validateRequest(createProjectSchema), projectController.createProject);
router.put("/:slug", requireAdmin, projectUpload, validateRequest(updateProjectSchema), projectController.updateProject);
router.delete("/:slug", requireAdmin, projectController.deleteProject);

export const projectRoutes = router;
