import { NextFunction, Response } from 'express';
import { HttpError, type AuthRequest } from '../types';
import {
  createTasksFromTemplateForUser,
  createTemplateRecord,
  deleteTemplateForOwner,
  listTemplates,
  updateTemplateForOwner,
} from '../services/templateService';
import { normalizeRouteError } from '../utils/normalizeRouteError';
import { parseWithZod } from '../utils/parseWithZod';
import {
  createTasksFromTemplateBodySchema,
  createTemplateBodySchema,
  idParamSchema,
  templateListQuerySchema,
  updateTemplateBodySchema,
} from '../validation';

export const getTemplates = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const q = parseWithZod(templateListQuerySchema, req.query);
    const templates = await listTemplates({
      category: q.category,
    });
    res.json(templates);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const createTemplate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      throw new HttpError(401, 'Authentication required');
    }

    const body = parseWithZod(createTemplateBodySchema, req.body);
    const tpl = await createTemplateRecord({
      userId,
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      category: body.category,
    });
    res.status(201).json(tpl);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const updateTemplate = async (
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
    const body = parseWithZod(updateTemplateBodySchema, req.body);

    const tpl = await updateTemplateForOwner({
      templateId: id,
      ownerId: userId,
      data: {
        ...(body.title !== undefined ? { title: body.title } : {}),
        ...('description' in body ? { description: body.description } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
        ...(body.priority !== undefined ? { priority: body.priority } : {}),
        ...('category' in body ? { category: body.category } : {}),
      },
    });
    res.json(tpl);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const deleteTemplate = async (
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
    await deleteTemplateForOwner(id, userId);
    res.status(204).send();
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const createTasksFromTemplate = async (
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
    const body = parseWithZod(createTasksFromTemplateBodySchema, req.body);

    const tasks = await createTasksFromTemplateForUser({
      templateId: id,
      actingUserId: userId,
      count: body.count,
      assigneeIds: body.assigneeIds,
    });
    res.status(201).json(tasks);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
