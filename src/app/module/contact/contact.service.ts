import status from "http-status";
import { ObjectId } from "mongodb";
import { getDB } from "../../config/db.js";
import { sendAutoReplyEmail, sendNotificationEmail } from "../../config/email.js";
import AppError from "../../errorHelpers/AppError.js";
import {
  IContact,
  ICreateContactPayload,
  IUpdateContactPayload,
} from "./contact.interface.js";

const COLLECTION = "contacts";

const assertValidId = (id: string): ObjectId => {
  if (!ObjectId.isValid(id)) {
    throw new AppError(status.BAD_REQUEST, "Invalid contact ID format");
  }
  return new ObjectId(id);
};

export const contactService = {
  async getAllContacts(): Promise<IContact[]> {
    const db = getDB();
    return db.collection<IContact>(COLLECTION).find({}).sort({ createdAt: -1 }).toArray();
  },

  async getContactById(id: string): Promise<IContact> {
    const objectId = assertValidId(id);
    const db = getDB();
    const contact = await db.collection<IContact>(COLLECTION).findOne({ _id: objectId });

    if (!contact) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }

    return contact;
  },

  async createContact(payload: ICreateContactPayload) {
    const db = getDB();
    const newContact: IContact = {
      name: payload.name.trim(),
      email: payload.email.toLowerCase().trim(),
      message: payload.message.trim(),
      isRead: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection<IContact>(COLLECTION).insertOne(newContact);

    // Fire-and-forget emails to avoid delaying HTTP response
    sendAutoReplyEmail(newContact.email, newContact.name, newContact.message)
      .then(() => console.log("Auto-reply sent successfully"))
      .catch((err) => console.error("Failed to send auto-reply:", err));

    sendNotificationEmail({
      name: newContact.name,
      email: newContact.email,
      message: newContact.message,
      createdAt: newContact.createdAt,
    })
      .then(() => console.log("Notification sent successfully"))
      .catch((err) => console.error("Failed to send notification:", err));

    return {
      id: result.insertedId,
      name: newContact.name,
      email: newContact.email,
      message: newContact.message,
      createdAt: newContact.createdAt,
    };
  },

  async updateContact(id: string, payload: IUpdateContactPayload): Promise<void> {
    const objectId = assertValidId(id);
    const db = getDB();

    const updateData: Partial<IContact> = {
      updatedAt: new Date(),
    };
    if (payload.isRead !== undefined) {
      updateData.isRead = payload.isRead;
    }

    const result = await db
      .collection<IContact>(COLLECTION)
      .updateOne({ _id: objectId }, { $set: updateData });

    if (result.matchedCount === 0) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }
  },

  async markAsRead(id: string): Promise<void> {
    await this.updateContact(id, { isRead: true });
  },

  async deleteContact(id: string): Promise<void> {
    const objectId = assertValidId(id);
    const db = getDB();

    const result = await db
      .collection<IContact>(COLLECTION)
      .deleteOne({ _id: objectId });

    if (result.deletedCount === 0) {
      throw new AppError(status.NOT_FOUND, "Contact not found");
    }
  },
};
