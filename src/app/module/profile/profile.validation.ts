import { z } from "zod";

export const upsertProfileSchema = z.object({
  resumeLink: z.string().url("Resume link must be a valid URL").optional().or(z.literal("")),
});
