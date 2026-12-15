import crypto from "crypto";
import bcrypt from "bcrypt";
import status from "http-status";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import AppError from "../../errorHelpers/AppError.js";
import { AuthenticatedRequest } from "../../middleware/auth.js";
import { catchAsync } from "../../shared/catchAsync.js";
import { sendResponse } from "../../shared/sendResponse.js";

const timingSafeEqualString = (a: string, b: string): boolean => {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
};

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body as { email: string; password: string };

  const emailMatches = timingSafeEqualString(
    email.trim().toLowerCase(),
    env.ADMIN_EMAIL.trim().toLowerCase()
  );

  let passwordMatches = false;
  if (env.ADMIN_PASSWORD_HASH) {
    passwordMatches = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH);
  } else {
    passwordMatches = timingSafeEqualString(password, env.ADMIN_PASSWORD);
  }

  if (!emailMatches || !passwordMatches) {
    throw new AppError(status.UNAUTHORIZED, "Invalid email or password");
  }

  const token = jwt.sign(
    {
      email: env.ADMIN_EMAIL,
      role: "admin",
    },
    env.JWT_SECRET,
    { expiresIn: "24h" }
  );

  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Authenticated successfully",
    data: {
      email: env.ADMIN_EMAIL,
      token,
    },
  });
});

const verify = catchAsync(async (req: AuthenticatedRequest, res) => {
  sendResponse(res, {
    httpStatusCode: status.OK,
    success: true,
    message: "Token is valid",
    data: {
      email: req.admin?.email,
      valid: true,
    },
  });
});

export const authController = {
  login,
  verify,
};
