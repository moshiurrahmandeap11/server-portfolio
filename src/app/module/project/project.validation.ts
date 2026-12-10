import { z } from "zod";

const parseJsonArray = (val: unknown) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return val;
    }
  }
  return val;
};

const projectLinkSchema = z.object({
  name: z.string().min(1),
  url: z.string().url(),
});

export const createProjectSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z.string().min(1, "Slug is required"),
  seoTitle: z.string().trim().optional().nullable(),
  seoKeywords: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  short_description: z.string().min(1, "Short description is required"),
  description: z.string().min(1, "Description is required"),
  techStack: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  features: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  challenges: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  learnings: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  links: z.preprocess(parseJsonArray, z.array(projectLinkSchema).optional()),
  screenshots: z.preprocess(parseJsonArray, z.array(z.string()).optional()),
  order: z.coerce.number().int().nonnegative().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();
