import { z } from "zod";

export const subscribeNewsletterSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});
