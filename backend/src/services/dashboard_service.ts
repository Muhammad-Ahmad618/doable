import {
  getAtRiskTasks,
  getDashboardStats,
  getDashboardTrends,
  getRecentTasks,
} from "@/models/p_dashboard_model.js";

export const fetchDashboardStatsService = async (userId: number) => {
  const stats = await getDashboardStats(userId);

  return {
    total: Number(stats.total),
    completed: Number(stats.completed),
    in_progress: Number(stats.inprogress),
    pending: Number(stats.pending),
    overdue: Number(stats.overdue),
  };
};

export const fetchDashboardTrendsService = async (
  userId: number,
  mode: string,
) => {
  const trends = await getDashboardTrends(userId, mode);

  return trends.map((item) => ({
    period: item.period,
    completed: Number(item.completed),
    in_progress: Number(item.in_progress),
    pending: Number(item.pending),
    overdue: Number(item.overdue),
  }));
};

export const fetchRecentTasksService = async (userId: number) => {
  return getRecentTasks(userId);
};

export const fetchAtRiskTasksService = async (userId: number) => {
  return getAtRiskTasks(userId);
};
