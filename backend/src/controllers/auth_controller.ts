import { Request, Response } from "express";
import {
  forgotPasswordService,
  loginService,
  logoutService,
  refreshService,
  registerService,
  resetPasswordService,
} from "@/services/auth_service.js";
import { AppError } from "@/utils/app_error.js";

const cookieOptions = (maxAge?: number) => {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: (isProduction ? "none" : "lax") as "none" | "lax",
    ...(maxAge !== undefined ? { maxAge } : {}),
  };
};

// Login Logic
export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError("User not found", 404);
  }

  const result = await loginService({ email, password });

  res.cookie("accessToken", result.accesstoken, cookieOptions(15 * 60 * 1000));
  res.cookie(
    "refreshToken",
    result.refreshtoken,
    cookieOptions(7 * 24 * 60 * 60 * 1000),
  );

  return res.status(200).json({
    message: "User logged in successfully",
    user: result.user,
  });
};

// Sign Up
export const register = async (req: Request, res: Response) => {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    throw new AppError("Email password and name are required", 404);
  }

  const result = await registerService(email, password, name);

  return res.status(201).json({
    message: "User created successfully",
    data: result.data,
  });
};

// forgot password
export const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError("Email is required", 400);
  }

  await forgotPasswordService(email);

  return res
    .status(200)
    .json({ message: "If that email exists, a reset link has been sent." });
};

// reset password
export const resetPassword = async (req: Request, res: Response) => {
  const { token, newPassword } = req.body;

  if (!token) {
    throw new AppError("Token Required", 404);
  }

  const user = await resetPasswordService(token, newPassword);

  return res
    .status(200)
    .json({ message: "Password Updated successfully", data: user });
};

export const logout = async (req: Request, res: Response) => {
  if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

  await logoutService(req.user.id);

  res.clearCookie("accessToken", cookieOptions());
  res.clearCookie("refreshToken", cookieOptions());

  return res.status(200).json({ message: "User logged out successfully" });
};

export const refresh = async (req: Request, res: Response) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new AppError("You are not logged in", 401);
  }

  const accessToken = await refreshService(refreshToken);

  res.cookie("accessToken", accessToken, cookieOptions(15 * 60 * 1000));

  return res.status(200).json({
    message: "Access token generated successfully",
  });
};
