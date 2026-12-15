import { Router } from "express";
import { upload } from "../../config/cloudinary.js";
import { requireAdmin } from "../../middleware/auth.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { profileController } from "./profile.controller.js";
import { upsertProfileSchema } from "./profile.validation.js";

const router = Router();

const profileUpload = upload.fields([{ name: "profilePicture", maxCount: 1 }]);

router.get("/", profileController.getProfile);
router.post("/", requireAdmin, profileUpload, validateRequest(upsertProfileSchema), profileController.createProfile);
router.put("/", requireAdmin, profileUpload, validateRequest(upsertProfileSchema), profileController.updateProfile);
router.put("/remove-picture", requireAdmin, profileController.removePicture);
router.put("/remove-resume", requireAdmin, profileController.removeResume);

export const profileRoutes = router;
