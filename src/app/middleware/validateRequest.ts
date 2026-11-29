import { NextFunction, Request, Response } from "express";
import status from "http-status";
import { ZodType } from "zod";
import AppError from "../errorHelpers/AppError.js";

export const validateRequest = (zodSchema: ZodType) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (typeof req.body?.data === "string") {
      try {
        req.body = JSON.parse(req.body.data);
      } catch {
        next(new AppError(status.BAD_REQUEST, "Invalid JSON in 'data' field"));
        return;
      }
    }

    const parsedResult = zodSchema.safeParse(req.body);
    if (!parsedResult.success) {
      next(parsedResult.error);
      return;
    }

    req.body = parsedResult.data;
    next();
  };
};
