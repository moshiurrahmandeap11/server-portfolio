import { Router } from "express";
import { authRoutes } from "../module/auth/auth.route.js";
import { blogRoutes } from "../module/blog/blog.route.js";
import { contactRoutes } from "../module/contact/contact.route.js";
import { newsletterRoutes } from "../module/newsletter/newsletter.route.js";
import { profileRoutes } from "../module/profile/profile.route.js";
import { projectRoutes } from "../module/project/project.route.js";

const router = Router();

router.use("/auth", authRoutes);
router.use("/blogs", blogRoutes);
router.use("/contacts", contactRoutes);
router.use("/newsletter", newsletterRoutes);
router.use("/profile", profileRoutes);
router.use("/projects", projectRoutes);

export const IndexRoutes = router;
