import { z } from "zod";

export const createContactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters long"),
  email: z.string().trim().email("Please provide a valid email address"),
  message: z.string().trim().min(10, "Message must be at least 10 characters long"),
});

export const updateContactSchema = z.object({
  isRead: z.boolean().optional(),
});
