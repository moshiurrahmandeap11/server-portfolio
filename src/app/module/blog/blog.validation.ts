import { z } from "zod";

const parseStringArray = (val: unknown): string[] => {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((v) => String(v).trim()).filter(Boolean);
        }
      } catch {
        // Fall through to comma-split
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

export const createBlogSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().trim().optional(),
  content: z.string().min(1, "Content is required"),
  author: z.string().min(1, "Author is required"),
  description: z.string().optional(),
  metaTitle: z.string().trim().optional(),
  metaDescription: z.string().trim().optional(),
  focusKeyword: z.string().trim().optional(),
  secondaryKeywords: z.preprocess(parseStringArray, z.array(z.string()).default([])),
  category: z.string().trim().optional(),
  tags: z.preprocess(parseStringArray, z.array(z.string()).default([])),
});

export const updateBlogSchema = z.object({
  title: z.string().min(1).optional(),
  slug: z.string().trim().optional(),
  content: z.string().min(1).optional(),
  author: z.string().min(1).optional(),
  description: z.string().optional(),
  metaTitle: z.string().trim().optional(),
  metaDescription: z.string().trim().optional(),
  focusKeyword: z.string().trim().optional(),
  secondaryKeywords: z.preprocess(
    (v) => (v === undefined ? undefined : parseStringArray(v)),
    z.array(z.string()).optional()
  ),
  category: z.string().trim().optional(),
  tags: z.preprocess(
    (v) => (v === undefined ? undefined : parseStringArray(v)),
    z.array(z.string()).optional()
  ),
});

export const likeBlogSchema = z.object({
  action: z.enum(["like", "unlike"]).optional().default("like"),
});
