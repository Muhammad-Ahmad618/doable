import { Request, Response } from "express";
import {
  clearAllNotificationsService,
  deleteNotificationService,
  fetchAllNotificationsService,
  markAllReadService,
  markNotificationReadService,
  triggerDueNotificationsService,
} from "@/services/notification_service.js";
import { AppError } from "@/utils/app_error.js";

export const fetchAllNotifications = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const limit = Math.min(Number(req.query.limit) || 20, 50);
  const page = Math.max(Number(req.query.page) || 1, 1);
  const unreadOnly = req.query.status === "unread";

  const result = await fetchAllNotificationsService(
    userId,
    limit,
    page,
    unreadOnly,
  );

  return res.status(200).json({
    message: "Notifications fetched successfully",
    ...result,
  });
};

export const markNotificationRead = async (req: Request, res: Response) => {
  const userId = req.user?.id;
  const { notification_id } = req.body;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  if (!notification_id) {
    throw new AppError("Notification ID is required", 400);
  }

  const response = await markNotificationReadService(notification_id, userId);

  return res.status(200).json({
    message: "Notification marked as read successfully",
    data: response,
  });
};

export const markAllRead = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const response = await markAllReadService(userId);

  if (!response) {
    return res.status(200).json({ message: "No notification Found" });
  }

  return res.status(200).json({
    message: "All notifications marked as read successfully",
    data: response,
  });
};

export const deleteNotification = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const { notification_id } = req.body;

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  if (isNaN(notification_id)) {
    throw new AppError("Notification ID is required", 400);
  }

  const response = await deleteNotificationService(notification_id, userId);

  return res.status(200).json({
    message: "Notification removed successfully",
    data: response,
  });
};

export const clearAllNotifications = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const response = await clearAllNotificationsService(userId);

  return res.status(200).json({
    message: "All notifications removed successfully",
    data: response,
  });
};

export const EventBasedNotification = async (req: Request, res: Response) => {
  if (req?.headers["x-cron-secret"] !== process.env.CRON_SECRET) {
    throw new AppError("Unauthorized", 401);
  }

  await triggerDueNotificationsService();

  return res.status(200).json({ success: true });
};
