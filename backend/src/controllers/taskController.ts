import { NextFunction, Response } from 'express';
import { Prisma } from '@prisma/client';
import { HttpError, type AuthRequest } from '../types';
import {
  createTaskWithAssignees,
  deleteTaskByIdForUser,
  findTaskDetailForUser,
  findTasksForList,
  updateTaskWithAssignees,
} from '../services/taskService';
import { normalizeRouteError } from '../utils/normalizeRouteError';
import { parseWithZod } from '../utils/parseWithZod';
import {
  createTaskBodySchema,
  idParamSchema,
  taskListQuerySchema,
  updateTaskBodySchema,
} from '../validation';

export const getTasks = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }
    const q = parseWithZod(taskListQuerySchema, req.query);
    const searchTerm =
      q.search && q.search.trim() !== '' ? q.search.trim() : undefined;

    const tasks = await findTasksForList({
      userId,
      status: q.status,
      searchTerm,
    });

    res.json(tasks);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const createTask = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const body = parseWithZod(createTaskBodySchema, req.body);
    const {
      title,
      description,
      status = 'TODO',
      priority = 'MEDIUM',
      assigneeIds,
    } = body;

    const task = await createTaskWithAssignees({
      userId,
      title,
      description,
      status,
      priority,
      assigneeIds,
    });

    res.status(201).json(task);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

/** `assigneeIds` on update: omitted leaves assignments unchanged; only the task owner may send it. */
export const updateTask = async (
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
    const body = parseWithZod(updateTaskBodySchema, req.body);

    const assigneeIdsProvided = 'assigneeIds' in body;

    const data: Prisma.TaskUpdateInput = {};
    if (body.title !== undefined) data.title = body.title;
    if ('description' in body) {
      data.description = body.description ?? null;
    }
    if (body.status !== undefined) data.status = body.status;
    if (body.priority !== undefined) data.priority = body.priority;

    const task = await updateTaskWithAssignees({
      taskId: id,
      actingUserId: userId,
      data,
      assigneeIdsProvided,
      assigneeIds: body.assigneeIds,
    });

    res.json(task);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const deleteTask = async (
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

    await deleteTaskByIdForUser(id, userId);

    res.status(204).send();
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const getTaskById = async (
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

    const task = await findTaskDetailForUser(id, userId);

    res.json(task);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
