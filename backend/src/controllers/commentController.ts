import { NextFunction, Response } from 'express';
import { HttpError, type AuthRequest } from '../types';
import {
  createCommentForTask,
  deleteCommentIfAllowed,
  listCommentsForTask,
} from '../services/commentService';
import { normalizeRouteError } from '../utils/normalizeRouteError';
import { parseWithZod } from '../utils/parseWithZod';
import {
  commentCreateBodySchema,
  commentListQuerySchema,
  idParamSchema,
} from '../validation';

export const createComment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }
    const { taskId, content } = parseWithZod(commentCreateBodySchema, req.body);

    const comment = await createCommentForTask({ taskId, userId, content });

    res.status(201).json(comment);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const getComments = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const { taskId } = parseWithZod(commentListQuerySchema, req.query);

    const comments = await listCommentsForTask(taskId, userId);

    res.json(comments);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const deleteComment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }
    const { id } = parseWithZod(idParamSchema, req.params);

    await deleteCommentIfAllowed(id, userId);

    res.status(204).send();
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
