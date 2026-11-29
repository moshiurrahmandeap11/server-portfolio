import { ErrorRequestHandler } from "express";
import status from "http-status";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import AppError from "../errorHelpers/AppError.js";
import { handleZodError } from "../errorHelpers/handleZodError.js";
import { TErrorSource } from "../interfaces/error.interface.js";

export const globalErrorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let statusCode: number = status.INTERNAL_SERVER_ERROR;
  let message = "Internal Server Error";
  let errorSources: TErrorSource[] = [
    {
      path: "",
      message: "Something went wrong",
    },
  ];

  if (err instanceof ZodError) {
    const simplified = handleZodError(err);
    statusCode = simplified.statusCode;
    message = simplified.message;
    errorSources = simplified.errorSources;
  } else if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errorSources = [{ path: "", message: err.message }];
  } else if (err?.name === "CastError" || err?.name === "BSONError") {
    statusCode = status.BAD_REQUEST;
    message = "Resource not found or invalid ID format";
    errorSources = [{ path: "id", message }];
  } else if (err instanceof Error) {
    message = err.message || message;
    errorSources = [{ path: "", message }];
  }

  res.status(statusCode).json({
    success: false,
    message,
    errorSources,
    ...(env.NODE_ENV === "development" ? { stack: err?.stack } : {}),
  });
};
