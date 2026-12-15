import status from "http-status";
import AppError from "../../errorHelpers/AppError.js";
import { prisma } from "../../lib/prisma.js";

export const newsletterService = {
  async subscribe(email: string) {
    const normalized = email.trim().toLowerCase();
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email: normalized },
    });

    if (existing) {
      throw new AppError(status.CONFLICT, "You are already subscribed!");
    }

    return prisma.newsletterSubscriber.create({
      data: { email: normalized },
    });
  },

  async getAllSubscribers() {
    return prisma.newsletterSubscriber.findMany({
      orderBy: { createdAt: "desc" },
    });
  },

  async removeSubscriber(id: string) {
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Subscriber not found");
    }

    await prisma.newsletterSubscriber.delete({ where: { id } });
  },
};
