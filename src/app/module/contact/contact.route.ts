import { Router } from "express";
import { strictLimiter } from "../../middleware/rateLimiter.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { contactController } from "./contact.controller.js";
import { createContactSchema, updateContactSchema } from "./contact.validation.js";

const router = Router();

router.get("/", contactController.getAllContacts);
router.get("/:id", contactController.getContactById);
router.post("/", strictLimiter, validateRequest(createContactSchema), contactController.createContact);
router.put("/:id", validateRequest(updateContactSchema), contactController.updateContact);
router.patch("/:id/read", contactController.markContactRead);
router.delete("/:id", contactController.deleteContact);

export const contactRoutes = router;
