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
  short_description: z.string().min(1, "Short description is required"),
  description: z.string().min(1, "Description is required"),
  techStack: z.preprocess(parseJsonArray, z.array(z.string()).default([])),
  features: z.preprocess(parseJsonArray, z.array(z.string()).default([])),
  challenges: z.preprocess(parseJsonArray, z.array(z.string()).default([])),
  learnings: z.preprocess(parseJsonArray, z.array(z.string()).default([])),
  links: z.preprocess(parseJsonArray, z.array(projectLinkSchema).default([])),
  screenshots: z.preprocess(parseJsonArray, z.array(z.string()).default([])),
  order: z.coerce.number().int().nonnegative().optional(),
});

export const updateProjectSchema = createProjectSchema.partial();
