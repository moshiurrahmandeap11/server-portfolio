import status from "http-status";
import { cloudinary } from "../../config/cloudinary.js";
import { getDB } from "../../config/db.js";
import AppError from "../../errorHelpers/AppError.js";
import { IProfile, IProfileFiles, IProfilePayload } from "./profile.interface.js";

const COLLECTION = "profile";

export const profileService = {
  async getProfile(): Promise<IProfile> {
    const db = getDB();
    const profile = await db.collection<IProfile>(COLLECTION).findOne({});

    if (!profile) {
      throw new AppError(status.NOT_FOUND, "Profile not found");
    }

    return profile;
  },

  async createProfile(payload: IProfilePayload, files?: IProfileFiles): Promise<IProfile> {
    const db = getDB();
    const collection = db.collection<IProfile>(COLLECTION);

    const existing = await collection.findOne({});
    if (existing) {
      throw new AppError(status.BAD_REQUEST, "Profile already exists. Use PUT to update.");
    }

    const picFile = files?.profilePicture?.[0];
    const profile: IProfile = {
      profilePicture: picFile
        ? { url: picFile.path, publicId: picFile.filename, mediaType: "image" }
        : null,
      resume: payload.resumeLink
        ? { url: payload.resumeLink, fileName: "Resume.pdf" }
        : null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await collection.insertOne(profile);
    return { ...profile, _id: result.insertedId };
  },

  async updateProfile(payload: IProfilePayload, files?: IProfileFiles): Promise<IProfile> {
    const db = getDB();
    const collection = db.collection<IProfile>(COLLECTION);

    const existing = await collection.findOne({});
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found. Use POST to create first.");
    }

    const updateData: Partial<IProfile> = {
      updatedAt: new Date(),
      profilePicture: existing.profilePicture,
      resume: existing.resume,
    };

    const picFile = files?.profilePicture?.[0];
    if (picFile) {
      if (existing.profilePicture?.publicId) {
        await cloudinary.uploader.destroy(existing.profilePicture.publicId);
      }
      updateData.profilePicture = {
        url: picFile.path,
        publicId: picFile.filename,
        mediaType: "image",
      };
    }

    if (payload.resumeLink) {
      updateData.resume = {
        url: payload.resumeLink,
        fileName: "Resume.pdf",
      };
    }

    await collection.updateOne({ _id: existing._id }, { $set: updateData });
    const updated = await collection.findOne({ _id: existing._id });

    if (!updated) {
      throw new AppError(status.NOT_FOUND, "Profile not found");
    }

    return updated;
  },

  async removeProfilePicture(): Promise<void> {
    const db = getDB();
    const collection = db.collection<IProfile>(COLLECTION);

    const existing = await collection.findOne({});
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found.");
    }

    if (existing.profilePicture?.publicId) {
      await cloudinary.uploader.destroy(existing.profilePicture.publicId);
    }

    await collection.updateOne(
      { _id: existing._id },
      { $set: { profilePicture: null, updatedAt: new Date() } }
    );
  },

  async removeResume(): Promise<void> {
    const db = getDB();
    const collection = db.collection<IProfile>(COLLECTION);

    const existing = await collection.findOne({});
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found.");
    }

    await collection.updateOne(
      { _id: existing._id },
      { $set: { resume: null, updatedAt: new Date() } }
    );
  },
};
