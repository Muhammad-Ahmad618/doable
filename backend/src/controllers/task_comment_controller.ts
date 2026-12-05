import { Request, Response } from "express";
import {
  addCommentService,
  deleteCommentService,
  fetchAllCommentsService,
  hardDeleteCommentService,
  recoverCommentService,
  updateCommentService,
} from "@/services/comment_service.js";
import { AppError } from "@/utils/app_error.js";

export const fetchAllCommentsOfATask = async (req: Request, res: Response) => {
  const taskId = Number(req.params?.task_id);
  const userId = Number(req.user?.id);

  if (isNaN(taskId)) {
    throw new AppError("Invalid Task ID Please Try Again.", 400);
  }

  const result = await fetchAllCommentsService(taskId, userId, req.user?.role);

  if (result.length === 0) {
    return res.status(200).json({ message: "No Comments Found", data: [] });
  }

  return res
    .status(200)
    .json({ message: "Comments Fetched Successfully", data: result });
};

export const AddComment = async (req: Request, res: Response) => {
  const taskId = Number(req.params?.task_id);
  const { content } = req.body;
  const userId = Number(req.user?.id);

  if (isNaN(taskId) || isNaN(userId)) {
    throw new AppError("Invalid Task ID or User ID Please Try Again.", 400);
  }

  if (typeof content !== "string" || !content.trim()) {
    throw new AppError("Comment Cannot Be Empty Please Try Again.", 400);
  }

  const result = await addCommentService(
    taskId,
    userId,
    content,
    req.user?.role,
  );

  return res
    .status(200)
    .json({ message: "Comment Created Successfully", data: result });
};

export const deleteComment = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);
  const userId = Number(req.user?.id);

  if (isNaN(commentId) || isNaN(userId)) {
    throw new AppError("Invalid Comment ID or User ID Please Try Again.", 400);
  }

  const result = await deleteCommentService(commentId, userId, req.user?.role);

  return res
    .status(200)
    .json({ message: "Comment Deleted Successfully", data: result });
};

export const hardDeleteComment = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);

  if (isNaN(commentId)) {
    throw new AppError("Invalid Comment ID Please Try Again.", 400);
  }

  const result = await hardDeleteCommentService(commentId, req.user?.role);

  return res
    .status(200)
    .json({ message: "Comment Hard Deleted Successfully", data: result });
};

export const recoverComment = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);

  if (isNaN(commentId)) {
    throw new AppError("Invalid Comment ID Please Try Again.", 400);
  }

  const result = await recoverCommentService(commentId, req.user?.role);

  return res
    .status(200)
    .json({ message: "Comment Restored Successfully", data: result });
};

export const updateComment = async (req: Request, res: Response) => {
  const commentId = Number(req.params.id);
  const { content } = req.body;
  const userId = Number(req.user?.id);

  if (isNaN(commentId) || isNaN(userId)) {
    throw new AppError("Invalid Comment ID or User ID Please Try Again.", 400);
  }

  if (content === "" || content === null || content === undefined) {
    throw new AppError("Comment Cannot Be Empty Please Try Again.", 400);
  }

  const result = await updateCommentService(commentId, userId, content);

  return res
    .status(200)
    .json({ message: "Comment Updated Successfully", data: result });
};
