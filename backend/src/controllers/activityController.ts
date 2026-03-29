import { NextFunction, Response } from 'express';
import { HttpError, type AuthRequest } from '../types';
import { listActivitiesForViewer } from '../services/activityService';
import { normalizeRouteError } from '../utils/normalizeRouteError';
import { parseWithZod } from '../utils/parseWithZod';
import { activityListQuerySchema } from '../validation';

export const getActivities = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const q = parseWithZod(activityListQuerySchema, req.query);

    const { items, total } = await listActivitiesForViewer({
      viewerId: userId,
      taskId: q.taskId,
      filterUserId: q.userId,
      entityType: q.entityType,
      from: q.from,
      to: q.to,
      limit: q.limit,
      offset: q.offset,
    });

    res.json({ items, total, limit: q.limit, offset: q.offset });
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
