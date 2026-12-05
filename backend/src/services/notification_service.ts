import {
  createDueNotifications,
  getAllNotifications,
  removeAllNotifications,
  removeNotification,
  updateAllNotificationsRead,
  updateNotificationRead,
} from "@/models/notification_model.js";
import { AppError } from "@/utils/app_error.js";

export const fetchAllNotificationsService = async (
  userId: number,
  limit: number,
  page: number,
  unreadOnly: boolean,
) => {
  const offset = (page - 1) * limit;
  const response = await getAllNotifications(userId, limit, offset, unreadOnly);

  return {
    data: response,
    page,
    limit,
    totalPages: Math.ceil(
      (unreadOnly ? response.unread : response.total) / limit,
    ),
  };
};

export const markNotificationReadService = async (
  notificationId: number,
  userId: number,
) => {
  const response = await updateNotificationRead(notificationId, userId);

  if (!response) {
    throw new AppError("Notification not found", 404);
  }

  return response;
};

export const markAllReadService = async (userId: number) => {
  return updateAllNotificationsRead(userId);
};

export const deleteNotificationService = async (
  notificationId: number,
  userId: number,
) => {
  const response = await removeNotification(notificationId, userId);

  if (!response) {
    throw new AppError("Notification not found", 404);
  }

  return response;
};

export const clearAllNotificationsService = async (userId: number) => {
  return removeAllNotifications(userId);
};

export const triggerDueNotificationsService = async () => {
  await createDueNotifications();
};
