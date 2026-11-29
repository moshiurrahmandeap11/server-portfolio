import { Router } from "express";
import { blogRoutes } from "../module/blog/blog.route.js";
import { contactRoutes } from "../module/contact/contact.route.js";
import { profileRoutes } from "../module/profile/profile.route.js";
import { projectRoutes } from "../module/project/project.route.js";

const router = Router();

router.use("/blogs", blogRoutes);
router.use("/contacts", contactRoutes);
router.use("/profile", profileRoutes);
router.use("/projects", projectRoutes);

export const IndexRoutes = router;
