import { NOTIFICATION_TYPES } from "@/constants/notifications.js";
import {
  changeTaskStatus,
  createTask,
  deleteAllSubtasks,
  deleteSubtask,
  getActiveTasksById,
  getAllSubTasks,
  getAllTasks,
  getDailyFocusTasks,
  getMyDeletedTasks,
  getMyTasks,
  getTaskAssignee,
  getTaskByAssignedTo,
  getTaskById,
  hardDeleteTask,
  restoreTask,
  saveSubTasks,
  softDeleteTask,
  updateDueDate,
  updatePriority,
  updateSubtaskStatus,
  updateTask,
} from "@/models/tasks_model.js";
import {
  generateDailyFocus,
  generateRiskReport,
  generateTaskBreakDown,
} from "@/services/ai_service.js";
import { AppError } from "@/utils/app_error.js";
import { notifyTaskParticipants, notifyUser } from "@/utils/notify_user.js";

export type TaskStatus = "pending" | "in_progress" | "completed";
export type TaskPriority = "low" | "medium" | "high";
export type SubtaskStatus = "pending" | "completed";

export interface CreateTaskInput {
  title: string;
  description: string;
  workspace_id?: number;
  assigned_to?: number;
  priority: TaskPriority;
  due_date: string;
}

export interface UpdateTaskDetailsInput {
  title: string;
  description: string;
  status: TaskStatus;
  assigned_to?: number;
  priority: TaskPriority;
  due_date: string;
}

export interface SubtaskInput {
  title: string;
  description: string;
  priority: TaskPriority;
  due_date?: Date;
}

const getStartOfToday = () => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  return startOfToday;
};

const getActiveTaskOrThrow = async (taskId: number) => {
  const task = await getTaskById(taskId);

  if (!task || task.deleted_at !== null) {
    throw new AppError("Task not found", 404);
  }

  return task;
};

export const fetchAllTasksService = async (
  limit: number,
  offset: number,
  status: TaskStatus | null,
) => {
  return getAllTasks(limit, offset, status ?? undefined);
};

export const fetchMyTasksService = async (
  userId: number,
  limit: number,
  offset: number,
  status: TaskStatus | null,
) => {
  return getMyTasks(userId, limit, offset, status);
};

export const addNewTaskService = async (
  userId: number,
  input: CreateTaskInput,
) => {
  const dueDate = new Date(input.due_date);

  if (dueDate < getStartOfToday()) {
    throw new AppError("Due date cannot be in the past", 400);
  }

  const task = await createTask(
    input.title,
    input.description,
    input.priority,
    dueDate,
    userId,
    input.workspace_id,
    input.assigned_to,
  );

  await notifyUser(
    userId,
    input.assigned_to ? Number(input.assigned_to) : null,
    task?.task_id,
    NOTIFICATION_TYPES.TASK_ASSIGNED,
    `You are assigned "${task?.title}"`,
  );

  return task;
};

export const updateTaskDetailsService = async (
  taskId: number,
  userId: number,
  input: UpdateTaskDetailsInput,
) => {
  const dueDate = new Date(input.due_date);

  if (dueDate < getStartOfToday()) {
    throw new AppError("Due Date Cannot Be In The Past", 400);
  }

  const oldAssignee = await getTaskAssignee(taskId);

  const task = await updateTask(
    taskId,
    userId,
    input.title,
    input.description,
    input.status,
    input.priority,
    dueDate,
    input.assigned_to,
  );

  const newAssignee = input.assigned_to ? Number(input.assigned_to) : null;

  if (newAssignee && newAssignee !== oldAssignee) {
    await notifyUser(
      userId,
      newAssignee,
      taskId,
      NOTIFICATION_TYPES.TASK_UPDATED,
      `You were Assigend ${task?.title}`,
    );
  } else if (newAssignee) {
    await notifyUser(
      userId,
      newAssignee,
      taskId,
      NOTIFICATION_TYPES.TASK_UPDATED,
      `${task?.title} was updated`,
    );
  }

  return task;
};

export const updateTaskStatusService = async (
  taskId: number,
  userId: number,
  status: TaskStatus,
) => {
  const task = await changeTaskStatus(taskId, userId, status);

  await notifyTaskParticipants(
    userId,
    task,
    NOTIFICATION_TYPES.TASK_STATUS_CHANGED,
    `${task.title} status changed to ${status}`,
  );

  return task;
};

export const updateTaskPriorityService = async (
  taskId: number,
  userId: number,
  priority: TaskPriority,
) => {
  const response = await updatePriority(taskId, userId, priority);

  await notifyTaskParticipants(
    userId,
    response,
    NOTIFICATION_TYPES.TASK_PRIORITY_CHANGED,
    `"${response.title}" priority updated to ${priority}`,
  );

  return response;
};

export const updateTaskDueDateService = async (
  taskId: number,
  userId: number,
  dueDateInput: string,
  role?: string,
) => {
  const dueDate = new Date(dueDateInput);

  if (dueDate < getStartOfToday()) {
    throw new AppError("Due Date cannot be in the past", 400);
  }

  const task = await getActiveTaskOrThrow(taskId);

  if (role !== "admin" && task.user_id !== userId) {
    throw new AppError("Forbidden", 404);
  }

  const result = await updateDueDate(taskId, userId, dueDateInput);

  await notifyTaskParticipants(
    userId,
    result,
    NOTIFICATION_TYPES.TASK_DUE_DATE_CHANGED,
    `"${result.title}" due date changed to ${dueDateInput}`,
  );

  return result;
};

export const fetchMyDeletedTasksService = async (userId: number) => {
  return getMyDeletedTasks(userId);
};

export const removeTaskService = async (
  taskId: number,
  userId: number,
  role?: string,
) => {
  const task = await getActiveTaskOrThrow(taskId);

  if (role !== "admin" && task.user_id !== userId) {
    throw new AppError("Forbidden", 403);
  }

  const result = await softDeleteTask(taskId);

  await notifyTaskParticipants(
    userId,
    result,
    NOTIFICATION_TYPES.TASK_DELETED,
    `"${result.title}" deleted successfully`,
  );

  return result;
};

export const hardDeleteTaskService = async (taskId: number) => {
  const task = await hardDeleteTask(taskId);

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  return task;
};

export const recoverTaskService = async (taskId: number, userId: number) => {
  const task = await restoreTask(taskId);

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  await notifyTaskParticipants(
    userId,
    task,
    NOTIFICATION_TYPES.TASK_RECOVERED,
    `${task?.title} Recovered Successfully`,
  );

  return task;
};

export const fetchAssignedTasksService = async (
  assigneeId: number,
  limit: number,
  offset: number,
  status: TaskStatus | null,
) => {
  const tasks = await getTaskByAssignedTo(assigneeId, limit, offset, status);

  if (tasks.length === 0) {
    throw new AppError("No tasks found for this user", 404);
  }

  return tasks;
};

export const getDailyFocusService = async (userId: number) => {
  const tasks = await getDailyFocusTasks(userId);

  try {
    const focus = await generateDailyFocus(tasks);
    return {
      task_analyzed: tasks.length,
      data: focus,
    };
  } catch (error: unknown) {
    const isAiUnavailable =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      error.status === 503;

    if (isAiUnavailable) {
      throw new AppError(
        "AI service is temporarily unavailable. Please try again in a moment.",
        503,
      );
    }

    throw error;
  }
};

export const breakdownTaskService = async (
  taskId: number,
  userId: number,
  regen = false,
) => {
  const task = await getTaskById(taskId);

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  const existingSubTasks = await getAllSubTasks(taskId);
  if (existingSubTasks.length > 0 && !regen) {
    throw new AppError(
      "Break down already exists, do you wish to regenerate?",
      409,
    );
  }

  const generated = await generateTaskBreakDown(task.title, task.description);

  if (generated.length === 0) {
    throw new AppError(
      "This task is already small enough, no breakdown needed",
      400,
    );
  }

  if (existingSubTasks.length > 0) {
    await deleteAllSubtasks(taskId);
  }

  const withDueDate = generated.map((subtask) => ({
    ...subtask,
    due_date: task.due_date,
  }));

  return saveSubTasks(withDueDate, taskId, userId);
};

export const saveTaskBreakdownService = async (
  taskId: number,
  userId: number,
  subtasks: SubtaskInput[],
) => {
  const parent = await getTaskById(taskId);

  if (!parent) {
    throw new AppError("Parent Task not found", 404);
  }

  const existingSubtasks = await getAllSubTasks(taskId);
  if (existingSubtasks.length > 0) {
    throw new AppError("Break Down already Saved", 409);
  }

  return saveSubTasks(subtasks, taskId, userId);
};

export const getRiskReportService = async (userId: number) => {
  const tasks = await getActiveTasksById(userId);
  const riskReport = await generateRiskReport(tasks);

  return {
    task_analyzed: tasks.length,
    data: riskReport,
  };
};

export const fetchAllSubTasksService = async (taskId: number) => {
  return getAllSubTasks(taskId);
};

export const removeSubtaskService = async (
  subtaskId: number,
  taskId: number,
) => {
  return deleteSubtask(subtaskId, taskId);
};

export const toggleSubtaskStatusService = async (
  taskId: number,
  subtaskId: number,
  status: SubtaskStatus,
) => {
  return updateSubtaskStatus(taskId, subtaskId, status);
};
