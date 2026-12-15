import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.js";
import { strictLimiter } from "../../middleware/rateLimiter.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { contactController } from "./contact.controller.js";
import { createContactSchema, updateContactSchema } from "./contact.validation.js";

const router = Router();

router.get("/", requireAdmin, contactController.getAllContacts);
router.get("/:id", requireAdmin, contactController.getContactById);
router.post("/", strictLimiter, validateRequest(createContactSchema), contactController.createContact);
router.put("/:id", requireAdmin, validateRequest(updateContactSchema), contactController.updateContact);
router.patch("/:id/read", requireAdmin, contactController.markContactRead);
router.delete("/:id", requireAdmin, contactController.deleteContact);

export const contactRoutes = router;
