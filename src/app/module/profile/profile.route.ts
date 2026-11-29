import { Router } from "express";
import { upload } from "../../config/cloudinary.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { profileController } from "./profile.controller.js";
import { upsertProfileSchema } from "./profile.validation.js";

const router = Router();

const profileUpload = upload.fields([{ name: "profilePicture", maxCount: 1 }]);

router.get("/", profileController.getProfile);
router.post("/", profileUpload, validateRequest(upsertProfileSchema), profileController.createProfile);
router.put("/", profileUpload, validateRequest(upsertProfileSchema), profileController.updateProfile);
router.put("/remove-picture", profileController.removePicture);
router.put("/remove-resume", profileController.removeResume);

export const profileRoutes = router;
