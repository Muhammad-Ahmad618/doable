import bcrypt from "bcrypt";
import {
  checkExistingPassword,
  getAllUsers,
  getCurrentUser,
  getUserByEmail,
  getUserPreferences,
  harddeleteUser,
  restoreUser,
  softDeleteUser,
  updatePassword,
  updateUserProfile,
  upsertUserPreferences,
} from "@/models/users_model.js";
import { AppError } from "@/utils/app_error.js";
import { uploadImage } from "@/utils/upload_image.js";

const DEFAULT_USER_PREFERENCES = {
  in_app_notifications: true,
  at_risk_alerts: true,
  task_assigned: true,
  task_due_soon: true,
  comment_mentions: true,
  email_notifications: false,
};

export interface UpdateUserPreferencesInput {
  in_app_notifications?: boolean;
  at_risk_alerts?: boolean;
  task_assigned?: boolean;
  task_due_soon?: boolean;
  comment_mentions?: boolean;
}

export const fetchAllUsersService = async (
  limit: number,
  offset: number,
  role?: string,
) => {
  return getAllUsers(limit, offset, role);
};

export const fetchUserByEmailService = async (email: string) => {
  const user = await getUserByEmail(email);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const fetchCurrentUserService = async (userId: number) => {
  const user = await getCurrentUser(userId);

  if (!user) {
    throw new AppError("User not found", 401);
  }

  return user;
};

export const removeUserService = async (
  targetUserId: number,
  requesterId?: number,
  role?: string,
) => {
  if (role !== "admin" && requesterId !== targetUserId) {
    throw new AppError("Forbidden", 403);
  }

  const user = await softDeleteUser(targetUserId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const updateUserPasswordService = async (
  userId: number,
  current: string,
  newPassword: string,
) => {
  const existingPassword = await checkExistingPassword(userId);
  const isCurrentPasswordValid = await bcrypt.compare(
    current,
    existingPassword,
  );

  if (!isCurrentPasswordValid) {
    throw new AppError("Invalid Current Password", 400);
  }

  const isNewPasswordSameAsCurrent = await bcrypt.compare(
    newPassword,
    existingPassword,
  );

  if (isNewPasswordSameAsCurrent) {
    throw new AppError("New Password Cannot Be Same", 400);
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);
  await updatePassword(userId, hashedPassword);
};

export const deleteUserService = async (userId: number) => {
  const user = await harddeleteUser(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const recoverUserService = async (userId: number) => {
  const user = await restoreUser(userId);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  return user;
};

export const updateUserProfileService = async (
  userId: number,
  username: string,
  bio: string,
  fileBuffer?: Buffer,
) => {
  let avatarUrl: string | null = null;

  if (fileBuffer) {
    avatarUrl = await uploadImage(fileBuffer, "users/avatars");
  }

  return updateUserProfile(userId, username, bio, avatarUrl);
};

export const fetchUserPreferencesService = async (userId: number) => {
  const userPreferences = await getUserPreferences(userId);

  if (!userPreferences) {
    return {
      found: false,
      data: DEFAULT_USER_PREFERENCES,
    };
  }

  return {
    found: true,
    data: userPreferences,
  };
};

export const updateUserPreferencesService = async (
  userId: number,
  input: UpdateUserPreferencesInput,
) => {
  return upsertUserPreferences(
    userId,
    input.in_app_notifications ?? true,
    input.at_risk_alerts ?? true,
    input.task_assigned ?? true,
    input.task_due_soon ?? true,
    input.comment_mentions ?? true,
  );
};

export const deleteMyAccountService = async (userId: number) => {
  await softDeleteUser(userId);
};
