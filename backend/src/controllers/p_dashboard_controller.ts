import { Request, Response } from "express";
import {
  fetchAtRiskTasksService,
  fetchDashboardStatsService,
  fetchDashboardTrendsService,
  fetchRecentTasksService,
} from "@/services/dashboard_service.js";
import { AppError } from "@/utils/app_error.js";

const getAuthenticatedUserId = (req: Request): number => {
  if (!req?.user?.id) {
    throw new AppError("Unauthorized", 401);
  }

  return Number(req.user.id);
};

export const fetchDashboardStats = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);
  const data = await fetchDashboardStatsService(userId);

  return res.status(200).json({
    message: "Dashboard stats fetched successfully",
    data,
  });
};

export const fetchDashboardTrends = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);
  const mode = (req.query.mode as string) || "weekly";
  const data = await fetchDashboardTrendsService(userId, mode);

  return res.status(200).json({
    message: "Dashboard Trends fetched successfully",
    data,
  });
};

export const fetchRecentTasks = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);
  const tasks = await fetchRecentTasksService(userId);

  if (tasks.length === 0) {
    return res.status(200).json({
      message: "No task found",
      data: [],
    });
  }

  return res.status(200).json({
    message: "Recent tasks fetched successfully",
    data: tasks,
  });
};

export const fetchAtRiskTasks = async (req: Request, res: Response) => {
  const userId = getAuthenticatedUserId(req);
  const atRiskTasks = await fetchAtRiskTasksService(userId);

  return res.status(200).json({
    message: "At Risk Tasks fetched successfully",
    data: atRiskTasks,
  });
};
