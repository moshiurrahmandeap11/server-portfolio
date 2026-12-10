import { Router } from "express";
import { upload } from "../../config/cloudinary.js";
import { strictLimiter } from "../../middleware/rateLimiter.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { blogController } from "./blog.controller.js";
import {
  createBlogSchema,
  likeBlogSchema,
  updateBlogSchema,
} from "./blog.validation.js";

const router = Router();

const blogUpload = upload.fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "media", maxCount: 1 },
  { name: "files", maxCount: 5 },
]);

router.get("/", blogController.getAllBlogs);
router.get("/:id", blogController.getBlogById);
router.post("/:id/view", strictLimiter, blogController.incrementView);
router.post("/:id/like", strictLimiter, validateRequest(likeBlogSchema), blogController.toggleLike);
router.post("/", blogUpload, validateRequest(createBlogSchema), blogController.createBlog);
router.put("/:id", blogUpload, validateRequest(updateBlogSchema), blogController.updateBlog);
router.patch("/:id", blogUpload, validateRequest(updateBlogSchema), blogController.patchBlog);
router.delete("/:id", blogController.deleteBlog);

export const blogRoutes = router;
