import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.js";
import { strictLimiter } from "../../middleware/rateLimiter.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { newsletterController } from "./newsletter.controller.js";
import { subscribeNewsletterSchema } from "./newsletter.validation.js";

const router = Router();

router.post(
  "/subscribe",
  strictLimiter,
  validateRequest(subscribeNewsletterSchema),
  newsletterController.subscribe
);
router.get("/", requireAdmin, newsletterController.getAllSubscribers);
router.delete("/:id", requireAdmin, newsletterController.removeSubscriber);

export const newsletterRoutes = router;
