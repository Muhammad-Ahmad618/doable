export interface UpdateUserPreferencesInput {
  in_app_notifications?: boolean;
  at_risk_alerts?: boolean;
  task_assigned?: boolean;
  task_due_soon?: boolean;
  comment_mentions?: boolean;
}
