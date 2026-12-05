import { Request, Response } from "express";
import {
  addNewTaskService,
  breakdownTaskService,
  fetchAllSubTasksService,
  fetchAllTasksService,
  fetchAssignedTasksService,
  fetchMyDeletedTasksService,
  fetchMyTasksService,
  getDailyFocusService,
  getRiskReportService,
  hardDeleteTaskService,
  recoverTaskService,
  removeSubtaskService,
  removeTaskService,
  saveTaskBreakdownService,
  toggleSubtaskStatusService,
  updateTaskDetailsService,
  updateTaskDueDateService,
  updateTaskPriorityService,
  updateTaskStatusService,
} from "@/services/task_service.js";
import { AppError } from "@/utils/app_error.js";
import { TaskStatus } from "@/Types/tasks.js";

// Fetch All Tasks Accross DB
export const fetchAllTasks = async (req: Request, res: Response) => {
  const { limit, offset, status } = req.query;
  const limitNum = limit ? Number(limit) : 10;
  const offsetNum = offset ? Number(offset) : 0;
  const statusVal = (status as TaskStatus) || null;

  const tasks = await fetchAllTasksService(limitNum, offsetNum, statusVal);

  if (tasks.length === 0) {
    return res.status(200).json({ message: "No tasks found", data: [] });
  }

  return res
    .status(200)
    .json({ message: "Tasks fetched successfully", data: tasks });
};

export const fetchMyTasks = async (req: Request, res: Response) => {
  const { limit, offset, page, status } = req.query;
  const limitNum = limit ? Number(limit) : 10;
  const offsetNum = offset
    ? Number(offset)
    : page
      ? (Number(page) - 1) * limitNum
      : 0;
  const statusVal = (status as TaskStatus) || null;
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const { tasks, total } = await fetchMyTasksService(
    userId,
    limitNum,
    offsetNum,
    statusVal,
  );

  if (tasks.length === 0) {
    return res.status(200).json({
      message: "No tasks found for this user",
      data: [],
      pagination: {
        page: Math.floor(offsetNum / limitNum) + 1,
        limit: limitNum,
        total: 0,
        totalPages: 0,
      },
    });
  }

  return res.status(200).json({
    message: "Tasks fetched successfully",
    data: tasks,
    pagination: {
      page: Math.floor(offsetNum / limitNum) + 1,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

export const AddNewTask = async (req: Request, res: Response) => {
  const { title, description, workspace_id, assigned_to, priority, due_date } =
    req.body;
  const userId = Number(req.user?.id);

  if (!title || !description || !priority || !due_date) {
    throw new AppError(
      "Please provide title and description and priority and due date",
      400,
    );
  }

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const task = await addNewTaskService(userId, {
    title,
    description,
    workspace_id,
    assigned_to,
    priority,
    due_date,
  });

  return res
    .status(200)
    .json({ message: "Task created successfully", data: task });
};

export const updateTaskDetails = async (req: Request, res: Response) => {
  const { title, description, status, assigned_to, priority, due_date } =
    req.body;
  const id = Number(req.params.id);
  const userId = Number(req.user?.id);

  if (!title || !description || !status || !priority || !due_date) {
    throw new AppError("Please provide title, description and status", 400);
  }

  if (!id) {
    throw new AppError("Please provide task id", 400);
  }

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const task = await updateTaskDetailsService(id, userId, {
    title,
    description,
    status,
    assigned_to,
    priority,
    due_date,
  });

  return res
    .status(200)
    .json({ message: "Task updated successfully", data: task });
};

export const updateTaskStatus = async (req: Request, res: Response) => {
  const { status } = req.body;
  const taskId = Number(req.params?.id);
  const userId = Number(req.user?.id);

  if (!status) {
    throw new AppError("Please provide status", 400);
  }

  if (!taskId) {
    throw new AppError("Please provide task id", 400);
  }

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const task = await updateTaskStatusService(taskId, userId, status);

  return res
    .status(200)
    .json({ message: "Task status changed successfully", data: task });
};

export const updateTaskPriority = async (req: Request, res: Response) => {
  const taskId = Number(req.params.id);
  const userId = Number(req.user?.id);
  const { priority } = req.body;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  if (!taskId) {
    throw new AppError("Please provide task id", 400);
  }

  const response = await updateTaskPriorityService(taskId, userId, priority);

  return res.status(200).json({
    message: "Task priority updated successfully",
    data: response,
  });
};

export const updateTaskDueDate = async (req: Request, res: Response) => {
  const taskId = Number(req.params?.id);
  const userId = Number(req.user?.id);
  const { due_date } = req.body;

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  if (isNaN(taskId)) {
    throw new AppError("Task Id Not found Opearting Failed", 401);
  }

  const result = await updateTaskDueDateService(
    taskId,
    userId,
    due_date,
    req.user?.role,
  );

  return res.status(200).json({
    message: "Due Date Updated Successfully",
    data: result,
  });
};

export const fetchMyDeletedTasks = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const response = await fetchMyDeletedTasksService(userId);

  if (response.length === 0) {
    return res.status(200).json({ message: "There are no deleted tasks" });
  }

  return res.status(200).json({
    message: "fetched successfully",
    data: response,
  });
};

export const removeTask = async (req: Request, res: Response) => {
  const taskId = Number(req.params.id);
  const userId = Number(req.user?.id);

  if (!taskId) {
    throw new AppError("Please provide task id", 400);
  }

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const result = await removeTaskService(taskId, userId, req.user?.role);

  return res
    .status(200)
    .json({ message: "Task deleted successfully", data: result });
};

export const hardDeleteTaskController = async (req: Request, res: Response) => {
  const id = Number(req.params.id);

  if (!id) {
    throw new AppError("Please provide task id", 400);
  }

  const task = await hardDeleteTaskService(id);

  return res
    .status(200)
    .json({ message: "Task hard deleted successfully", data: task });
};

export const recoverTask = async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  if (!id) {
    throw new AppError("Please provide task id", 400);
  }

  const task = await recoverTaskService(id, userId);

  return res
    .status(200)
    .json({ message: "Task restored successfully", data: task });
};

export const fetchAssignedTasks = async (req: Request, res: Response) => {
  const { status, limit, offset } = req.query;
  const limitNum = limit ? Number(limit) : 10;
  const offsetNum = offset ? Number(offset) : 0;
  const assigneeId = Number(req.params.id);

  if (!assigneeId || isNaN(assigneeId)) {
    throw new AppError("Invalid user ID provided", 400);
  }

  const tasks = await fetchAssignedTasksService(
    assigneeId,
    limitNum,
    offsetNum,
    (status as TaskStatus) || null,
  );

  return res
    .status(200)
    .json({ message: "Tasks fetched successfully", data: tasks });
};

export const getDailyFocus = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const { task_analyzed, data } = await getDailyFocusService(userId);

  return res.status(200).json({
    message: "Daily focus generated successfully",
    task_analyzed,
    data,
  });
};

export const breakdownTask = async (req: Request, res: Response) => {
  const taskId = Number(req.params.id);
  const userId = Number(req.user?.id);
  const { regen = false } = req.body ?? {};

  if (isNaN(taskId)) {
    throw new AppError("Please provide task id", 400);
  }

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  const saved = await breakdownTaskService(taskId, userId, regen);

  return res.status(200).json({
    message: "Task breakdown generated successfully",
    data: saved,
  });
};

export const saveTaskBreakdown = async (req: Request, res: Response) => {
  const taskId = Number(req.params.id);
  const userId = Number(req.user?.id);
  const { subtasks } = req.body;

  if (isNaN(taskId)) {
    throw new AppError("Please provide task id", 400);
  }

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  if (!Array.isArray(subtasks) || subtasks.length === 0) {
    throw new AppError("Please provide subtasks to save", 400);
  }

  const saved = await saveTaskBreakdownService(taskId, userId, subtasks);

  return res.status(201).json({
    message: `${saved.length} subtasks created successfully`,
    data: saved,
  });
};

export const getRiskReport = async (req: Request, res: Response) => {
  const userId = req.user?.id;

  if (!userId) {
    throw new AppError("Unauthorized", 401);
  }

  const { task_analyzed, data } = await getRiskReportService(userId);

  return res.status(200).json({
    message: "Risk report generated successfully",
    task_analyzed,
    data,
  });
};

export const fetchAllSubTasks = async (req: Request, res: Response) => {
  const taskId = Number(req.params?.id);

  if (!taskId) {
    throw new AppError("Please provide task id", 400);
  }

  const subtasks = await fetchAllSubTasksService(taskId);

  return res.status(200).json({
    message: "Subtasks fetched successfully",
    data: subtasks,
  });
};

export const removeSubtask = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const subtaskId = Number(req.params.subtask_id);
  const taskId = Number(req.params?.id);

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  if (isNaN(taskId)) {
    throw new AppError("Parent Task Not Found", 401);
  }

  if (isNaN(subtaskId)) {
    throw new AppError("Sub Task id not found", 401);
  }

  const response = await removeSubtaskService(subtaskId, taskId);

  return res.status(200).json({
    message: "Sub Task deleted successfully",
    data: response,
  });
};

export const toggleSubtaskStatus = async (req: Request, res: Response) => {
  const userId = Number(req.user?.id);
  const subtaskId = Number(req.params.subtask_id);
  const taskId = Number(req.params?.id);
  const { status } = req.body;

  if (isNaN(userId)) {
    throw new AppError("Unauthorized", 401);
  }

  if (isNaN(taskId)) {
    throw new AppError("Parent Task Not Found", 401);
  }

  if (isNaN(subtaskId)) {
    throw new AppError("Sub Task id not found", 401);
  }

  const response = await toggleSubtaskStatusService(taskId, subtaskId, status);

  return res.status(200).json({
    message: "status update successfully",
    data: response,
  });
};
