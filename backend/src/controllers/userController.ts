import { NextFunction, Response } from 'express';
import { HttpError, type AuthRequest } from '../types';
import { listUsersPublic } from '../services/userService';
import { normalizeRouteError } from '../utils/normalizeRouteError';

export const listUsers = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const users = await listUsersPublic();

    res.json(users);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
