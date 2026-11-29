import { z } from "zod";

export const createBlogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string().min(1, "Content is required"),
  author: z.string().min(1, "Author is required"),
  description: z.string().optional(),
});

export const updateBlogSchema = z.object({
  title: z.string().min(1).optional(),
  content: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  description: z.string().optional(),
});

export const likeBlogSchema = z.object({
  action: z.enum(["like", "unlike"]).optional().default("like"),
});
