import status from "http-status";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";
import { contactService } from "./contact.service.js";

const getAllContacts = catchAsync(async (_req, res) => {
  const contacts = await contactService.getAllContacts();

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Contacts fetched successfully",
    count: contacts.length,
    data: contacts,
  });
});

const getContactById = catchAsync(async (req, res) => {
  const contact = await contactService.getContactById(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Contact fetched successfully",
    data: contact,
  });
});

const createContact = catchAsync(async (req, res) => {
  const created = await contactService.createContact(req.body);

  sendResponse(res, {
    httpStatusCode: status.CREATED,
    success: true,
    message: "Message sent successfully! Check your email for a confirmation.",
    data: created,
  });
});

const updateContact = catchAsync(async (req, res) => {
  await contactService.updateContact(String(req.params.id), req.body);

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Message updated successfully",
  });
});

const markContactRead = catchAsync(async (req, res) => {
  await contactService.markAsRead(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Message marked as read",
  });
});

const deleteContact = catchAsync(async (req, res) => {
  await contactService.deleteContact(String(req.params.id));

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Message deleted successfully",
  });
});

export const contactController = {
  getAllContacts,
  getContactById,
  createContact,
  updateContact,
  markContactRead,
  deleteContact,
};
