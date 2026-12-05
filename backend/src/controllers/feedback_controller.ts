import { Request, Response } from "express";
import { feedbackService } from "@/services/feedback_service.js";
import { AppError } from "@/utils/app_error.js";

export const sendFeedback = async (req: Request, res: Response) => {
  const user = req.user;
  const { type, message } = req.body;

  if (!user) {
    throw new AppError("unauthorized", 403);
  }

  if (typeof message !== "string" || message.trim() === "") {
    throw new AppError("Feedback cannot be empty", 400);
  }

  await feedbackService(user.username, user?.email, message, type);

  return res
    .status(200)
    .json({ success: true, message: "Feedback sent successfully" });
};
