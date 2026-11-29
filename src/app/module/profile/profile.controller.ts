import status from "http-status";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";
import { IProfileFiles } from "./profile.interface.js";
import { profileService } from "./profile.service.js";

const getProfile = catchAsync(async (_req, res) => {
  const profile = await profileService.getProfile();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Profile fetched successfully",
    data: profile,
  });
});

const createProfile = catchAsync(async (req, res) => {
  const files = req.files as IProfileFiles | undefined;
  const profile = await profileService.createProfile(req.body, files);

  sendResponse(res, {
    httpStatusCode: status.CREATED,
    success: true,
    message: "Profile created successfully",
    data: profile,
  });
});

const updateProfile = catchAsync(async (req, res) => {
  const files = req.files as IProfileFiles | undefined;
  const profile = await profileService.updateProfile(req.body, files);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Profile updated successfully",
    data: profile,
  });
});

const removePicture = catchAsync(async (_req, res) => {
  await profileService.removeProfilePicture();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Profile picture removed successfully",
  });
});

const removeResume = catchAsync(async (_req, res) => {
  await profileService.removeResume();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Resume removed successfully",
  });
});

export const profileController = {
  getProfile,
  createProfile,
  updateProfile,
  removePicture,
  removeResume,
};
