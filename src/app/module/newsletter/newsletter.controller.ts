import status from "http-status";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";
import { newsletterService } from "./newsletter.service.js";

const subscribe = catchAsync(async (req, res) => {
  const { email } = req.body as { email: string };
  const subscriber = await newsletterService.subscribe(email);

  sendResponse(res, {
    httpStatusCode: status.CREATED,
    success: true,
    message: "Successfully subscribed to the newsletter!",
    data: subscriber,
  });
});

const getAllSubscribers = catchAsync(async (_req, res) => {
  const subscribers = await newsletterService.getAllSubscribers();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Subscribers fetched successfully",
    count: subscribers.length,
    data: subscribers,
  });
});

const removeSubscriber = catchAsync(async (req, res) => {
  const id = String(req.params.id);
  await newsletterService.removeSubscriber(id);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Subscriber removed successfully",
  });
});

export const newsletterController = {
  subscribe,
  getAllSubscribers,
  removeSubscriber,
};
