import { Router } from "express";
import { requireAdmin } from "../../middleware/auth.js";
import { strictLimiter } from "../../middleware/rateLimiter.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { authController } from "./auth.controller.js";
import { loginSchema } from "./auth.validation.js";

const router = Router();

router.post("/login", strictLimiter, validateRequest(loginSchema), authController.login);
router.get("/verify", requireAdmin, authController.verify);

export const authRoutes = router;
