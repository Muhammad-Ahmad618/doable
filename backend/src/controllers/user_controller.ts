import { Request, Response } from "express";
import {
  deleteMyAccountService,
  deleteUserService,
  fetchAllUsersService,
  fetchCurrentUserService,
  fetchUserByEmailService,
  fetchUserPreferencesService,
  recoverUserService,
  removeUserService,
  updateUserPasswordService,
  updateUserPreferencesService,
  updateUserProfileService,
} from "@/services/user_service.js";
import { AppError } from "@/utils/app_error.js";

export const fetchAllUsers = async (req: Request, res: Response) => {
  const { limit, offset, role } = req.query;
  const limitNum = limit ? Number(limit) : 10;
  const offsetNum = offset ? Number(offset) : 0;
  const roleStr = role?.toString() || undefined;

  const users = await fetchAllUsersService(limitNum, offsetNum, roleStr);

  return res
    .status(200)
    .json({ message: "Users fetched successfully", data: users });
};

export const fetchUserByEmail = async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    throw new AppError("email is required", 400);
  }

  const user = await fetchUserByEmailService(email);

  return res
    .status(200)
    .json({ message: "User fetched successfully", data: user });
};

// Fetch currently logged in user
export const fetchCurrentUser = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("id is required", 400);
  }

  const user = await fetchCurrentUserService(userId);

  return res
    .status(200)
    .json({ message: "User fetched successfully", data: user });
};

// Soft delete a user
export const removeUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    throw new AppError("id is required", 400);
  }

  const user = await removeUserService(
    Number(id),
    req.user?.id,
    req.user?.role,
  );

  return res
    .status(200)
    .json({ message: "User deleted successfully", data: user });
};

export const updateUserPassword = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const { current, newPassword } = req.body;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  if (!current || !newPassword) {
    throw new AppError("Current Password and New Password is required", 400);
  }

  await updateUserPasswordService(userId, current, newPassword);

  return res.status(200).json({ message: "Password Updated successfully" });
};

// Permanently deletes the users
export const deleteUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    throw new AppError("id is required", 400);
  }

  const user = await deleteUserService(Number(id));

  return res
    .status(200)
    .json({ message: "User deleted successfully", data: user });
};

// Restores the soft deleted users
export const recoverUser = async (req: Request, res: Response) => {
  const { id } = req.params;

  if (!id) {
    throw new AppError("id is required", 400);
  }

  const user = await recoverUserService(Number(id));

  return res
    .status(200)
    .json({ message: "User restored successfully", data: user });
};

// Update users profile information
export const UpdateUserProfile = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const { username, bio } = req.body;

  if (!userId) {
    throw new AppError("Unauthorized", 400);
  }

  if (!username) {
    throw new AppError("Enter Valid Username", 400);
  }

  const user = await updateUserProfileService(
    userId,
    username,
    bio,
    req.file?.buffer,
  );

  return res.status(200).json({
    message: "Profile Updated Successfully",
    data: user,
  });
};

// Fetch Users Notification Preferences
export const fetchUserPreferences = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 400);
  }

  const result = await fetchUserPreferencesService(userId);

  if (!result.found) {
    return res.status(200).json({
      message: "No User Preferences Found",
      data: result.data,
    });
  }

  return res.status(200).json({
    message: "User Preferences Fetched Successfully",
    data: result.data,
  });
};

// Update user notification Preferences
export const updateUserPreferences = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const preferences = await updateUserPreferencesService(userId, req.body);

  return res.status(200).json({
    message: "User Preferences Updated Successfully",
    data: preferences,
  });
};

// Delete My account
export const deleteMyAccount = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  await deleteMyAccountService(userId);

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");

  return res.status(200).json({
    message: "Account Deleted Successfully",
  });
};
