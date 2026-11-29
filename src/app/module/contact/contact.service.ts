import { Contact } from "@prisma/client";
import status from "http-status";
import { sendAutoReplyEmail, sendNotificationEmail } from "../../config/email.js";
import AppError from "../../errorHelpers/AppError.js";
import { prisma } from "../../lib/prisma.js";
import {
  IContact,
  ICreateContactPayload,
  IUpdateContactPayload,
} from "./contact.interface.js";

const mapContact = (contact: Contact): IContact => ({
  id: contact.id,
  _id: contact.id,
  name: contact.name,
  email: contact.email,
  message: contact.message,
  isRead: contact.isRead,
  createdAt: contact.createdAt,
  updatedAt: contact.updatedAt,
});

export const contactService = {
  async getAllContacts(): Promise<IContact[]> {
    const contacts = await prisma.contact.findMany({
      orderBy: { createdAt: "desc" },
    });
    return contacts.map(mapContact);
  },

  async getContactById(id: string): Promise<IContact> {
    const contact = await prisma.contact.findUnique({ where: { id } });
    if (!contact) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }
    return mapContact(contact);
  },

  async createContact(payload: ICreateContactPayload) {
    const created = await prisma.contact.create({
      data: {
        name: payload.name.trim(),
        email: payload.email.toLowerCase().trim(),
        message: payload.message.trim(),
      },
    });

    const emailTasks = [
      sendAutoReplyEmail(created.email, created.name, created.message)
        .then(() => console.log("Auto-reply sent successfully"))
        .catch((err) => console.error("Failed to send auto-reply:", err)),
      sendNotificationEmail({
        name: created.name,
        email: created.email,
        message: created.message,
        createdAt: created.createdAt,
      })
        .then(() => console.log("Notification sent successfully"))
        .catch((err) => console.error("Failed to send notification:", err)),
    ];

    if (process.env.VERCEL) {
      await Promise.allSettled(emailTasks);
    }

    return {
      id: created.id,
      _id: created.id,
      name: created.name,
      email: created.email,
      message: created.message,
      createdAt: created.createdAt,
    };
  },

  async updateContact(id: string, payload: IUpdateContactPayload): Promise<void> {
    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }

    await prisma.contact.update({
      where: { id },
      data: {
        ...(payload.isRead !== undefined ? { isRead: payload.isRead } : {}),
      },
    });
  },

  async markAsRead(id: string): Promise<void> {
    await this.updateContact(id, { isRead: true });
  },

  async deleteContact(id: string): Promise<void> {
    const existing = await prisma.contact.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }

    await prisma.contact.delete({ where: { id } });
  },
};
