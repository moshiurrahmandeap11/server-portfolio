import { Prisma, Profile } from "@prisma/client";
import status from "http-status";
import { cloudinary } from "../../config/cloudinary.js";
import AppError from "../../errorHelpers/AppError.js";
import { prisma } from "../../lib/prisma.js";
import {
  IProfile,
  IProfileFiles,
  IProfilePayload,
  IProfilePicture,
  IResume,
} from "./profile.interface.js";

const mapProfile = (profile: Profile): IProfile => ({
  id: profile.id,
  _id: profile.id,
  profilePicture: (profile.profilePicture as unknown as IProfilePicture | null) ?? null,
  resume: (profile.resume as unknown as IResume | null) ?? null,
  createdAt: profile.createdAt,
  updatedAt: profile.updatedAt,
});

export const profileService = {
  async getProfile(): Promise<IProfile> {
    const profile = await prisma.profile.findFirst();
    if (!profile) {
      throw new AppError(status.NOT_FOUND, "Profile not found");
    }
    return mapProfile(profile);
  },

  async createProfile(payload: IProfilePayload, files?: IProfileFiles): Promise<IProfile> {
    const existing = await prisma.profile.findFirst();
    if (existing) {
      throw new AppError(status.BAD_REQUEST, "Profile already exists. Use PUT to update.");
    }

    const picFile = files?.profilePicture?.[0];
    const created = await prisma.profile.create({
      data: {
        profilePicture: picFile
          ? ({
              url: picFile.path,
              publicId: picFile.filename,
              mediaType: "image",
            } as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
        resume: payload.resumeLink
          ? ({
              url: payload.resumeLink,
              fileName: "Resume.pdf",
            } as unknown as Prisma.InputJsonValue)
          : Prisma.JsonNull,
      },
    });

    return mapProfile(created);
  },

  async updateProfile(payload: IProfilePayload, files?: IProfileFiles): Promise<IProfile> {
    const existing = await prisma.profile.findFirst();
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found. Use POST to create first.");
    }

    const existingMapped = mapProfile(existing);
    const data: Prisma.ProfileUpdateInput = {};

    const picFile = files?.profilePicture?.[0];
    if (picFile) {
      if (existingMapped.profilePicture?.publicId) {
        await cloudinary.uploader.destroy(existingMapped.profilePicture.publicId);
      }
      data.profilePicture = {
        url: picFile.path,
        publicId: picFile.filename,
        mediaType: "image",
      } as unknown as Prisma.InputJsonValue;
    }

    if (payload.resumeLink) {
      data.resume = {
        url: payload.resumeLink,
        fileName: "Resume.pdf",
      } as unknown as Prisma.InputJsonValue;
    }

    const updated = await prisma.profile.update({
      where: { id: existing.id },
      data,
    });

    return mapProfile(updated);
  },

  async removeProfilePicture(): Promise<void> {
    const existing = await prisma.profile.findFirst();
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found.");
    }

    const existingMapped = mapProfile(existing);
    if (existingMapped.profilePicture?.publicId) {
      await cloudinary.uploader.destroy(existingMapped.profilePicture.publicId);
    }

    await prisma.profile.update({
      where: { id: existing.id },
      data: { profilePicture: Prisma.JsonNull },
    });
  },

  async removeResume(): Promise<void> {
    const existing = await prisma.profile.findFirst();
    if (!existing) {
      throw new AppError(status.NOT_FOUND, "Profile not found.");
    }

    await prisma.profile.update({
      where: { id: existing.id },
      data: { resume: Prisma.JsonNull },
    });
  },
};
