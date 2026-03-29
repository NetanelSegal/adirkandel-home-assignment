export interface PublicUser {
  id: string;
  email: string;
  username: string;
  name?: string | null;
}

export interface User extends PublicUser {}

export interface TaskAssignmentRow {
  id: string;
  userId: string;
  user: PublicUser;
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user?: PublicUser;
  assignments?: TaskAssignmentRow[];
  comments?: Comment[];
}

export interface Comment {
  id: string;
  content: string;
  taskId: string;
  userId: string;
  createdAt: string;
  user?: PublicUser;
}

/** Request body for POST /tasks */
export type TaskCreateBody = {
  title: string;
  description?: string | null;
  status?: string;
  priority?: string;
  assigneeIds?: string[];
};

/** Request body for PUT /tasks/:id */
export type TaskUpdateBody = {
  title?: string;
  description?: string | null;
  status?: string;
  priority?: string;
  assigneeIds?: string[];
};

export type ApiResponse = unknown;

export type ActivityAction = 'CREATED' | 'UPDATED' | 'DELETED';

export type ActivityEntityType = 'TASK' | 'COMMENT' | 'ASSIGNMENT';

export type ActivityFilters = {
  taskId?: string;
  userId?: string;
  entityType?: ActivityEntityType;
  from?: string;
  to?: string;
  /** Page size for GET /activity (default 50). */
  limit?: number;
};

/** GET /activity */
export interface ActivityLogEntry {
  id: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string;
  taskId: string | null;
  userId: string;
  metadata: unknown;
  createdAt: string;
  user: PublicUser;
}

export interface ActivityListResponse {
  items: ActivityLogEntry[];
  total: number;
  limit: number;
  offset: number;
}

export interface TaskTemplate {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority: string;
  category?: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  user?: PublicUser;
}

export type TaskTemplateCreateBody = {
  title: string;
  description?: string | null;
  status?: string;
  priority?: string;
  category?: string | null;
};

export type TaskTemplateUpdateBody = Partial<TaskTemplateCreateBody>;

export type CreateTasksFromTemplateBody = {
  count?: number;
  assigneeIds?: string[];
};
