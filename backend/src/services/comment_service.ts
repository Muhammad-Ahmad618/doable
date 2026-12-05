import {
  createTaskComment,
  getAllComments,
  getCommentById,
  hardDeleteTaskComment,
  restoreTaskComment,
  softDeleteTaskComment,
  updateTaskComment,
} from "@/models/tasks_comments_model.js";
import { getTaskById } from "@/models/tasks_model.js";
import { AppError } from "@/utils/app_error.js";

const assertTaskAccess = async (
  taskId: number,
  userId: number,
  role?: string,
) => {
  const task = await getTaskById(taskId);

  if (!task || task.deleted_at !== null) {
    throw new AppError("Task Not Found !", 404);
  }

  if (
    role !== "admin" &&
    task.user_id !== userId &&
    task.assigned_to !== userId
  ) {
    throw new AppError("Forbidden", 403);
  }

  return task;
};

export const fetchAllCommentsService = async (
  taskId: number,
  userId: number,
  role?: string,
) => {
  await assertTaskAccess(taskId, userId, role);
  return getAllComments(taskId);
};

export const addCommentService = async (
  taskId: number,
  userId: number,
  content: string,
  role?: string,
) => {
  await assertTaskAccess(taskId, userId, role);
  return createTaskComment(taskId, userId, content);
};

export const deleteCommentService = async (
  commentId: number,
  userId: number,
  role?: string,
) => {
  const comment = await getCommentById(commentId);

  if (!comment || comment.deleted_at !== null) {
    throw new AppError("Comment Not Found", 404);
  }

  if (role !== "admin" && comment.user_id !== userId) {
    throw new AppError("Forbidden", 403);
  }

  return softDeleteTaskComment(commentId);
};

export const hardDeleteCommentService = async (
  commentId: number,
  role?: string,
) => {
  if (role !== "admin") {
    throw new AppError("Forbidden", 403);
  }

  const result = await hardDeleteTaskComment(commentId);

  if (!result) {
    throw new AppError("Comment Not Found", 404);
  }

  return result;
};

export const recoverCommentService = async (
  commentId: number,
  role?: string,
) => {
  if (role !== "admin") {
    throw new AppError("Forbidden", 403);
  }

  const result = await restoreTaskComment(commentId);

  if (!result) {
    throw new AppError("Comment Not Found", 404);
  }

  return result;
};

export const updateCommentService = async (
  commentId: number,
  userId: number,
  content: string,
) => {
  const result = await updateTaskComment(commentId, userId, content);

  if (!result) {
    throw new AppError("Comment Not Found or Unauthorized", 404);
  }

  return result;
};
