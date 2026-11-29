import status from "http-status";
import { ZodError } from "zod";
import { TErrorResponse, TErrorSource } from "../interfaces/error.interface.js";

export const handleZodError = (err: ZodError): TErrorResponse => {
  const errorSources: TErrorSource[] = err.issues.map((issue) => ({
    path: issue.path.join(".") || "body",
    message: issue.message,
  }));

  return {
    statusCode: status.BAD_REQUEST,
    message: errorSources[0]?.message || "Validation failed",
    errorSources,
  };
};
