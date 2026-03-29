import {
  type TaskPriority,
  type TaskStatus,
} from '@prisma/client';
import { prisma } from '../lib/prisma';
import { HttpError } from '../types';
import { createTaskWithAssignees } from './taskService';
import { userPublicSelect } from './userPublicSelect';

const templateInclude = {
  user: { select: userPublicSelect },
} as const;

export async function listTemplates(params: { category?: string | null }) {
  const where =
    params.category !== undefined &&
    params.category !== null &&
    params.category.trim() !== ''
      ? { category: params.category.trim() }
      : {};

  return prisma.taskTemplate.findMany({
    where,
    orderBy: [{ category: 'asc' }, { title: 'asc' }],
    include: templateInclude,
  });
}

export async function createTemplateRecord(params: {
  userId: string;
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  category?: string | null;
}) {
  const {
    userId,
    title,
    description,
    status = 'TODO',
    priority = 'MEDIUM',
    category,
  } = params;

  return prisma.taskTemplate.create({
    data: {
      title,
      description: description ?? undefined,
      status,
      priority,
      category: category?.trim() ? category.trim() : undefined,
      userId,
    },
    include: templateInclude,
  });
}

export async function updateTemplateForOwner(params: {
  templateId: string;
  ownerId: string;
  data: {
    title?: string;
    description?: string | null;
    status?: TaskStatus;
    priority?: TaskPriority;
    category?: string | null;
  };
}) {
  const { templateId, ownerId, data } = params;

  const existing = await prisma.taskTemplate.findFirst({
    where: { id: templateId, userId: ownerId },
  });
  if (!existing) {
    throw new HttpError(404, 'Template not found');
  }

  return prisma.taskTemplate.update({
    where: { id: templateId },
    data: {
      ...(data.title !== undefined ? { title: data.title } : {}),
      ...('description' in data ? { description: data.description } : {}),
      ...(data.status !== undefined ? { status: data.status } : {}),
      ...(data.priority !== undefined ? { priority: data.priority } : {}),
      ...('category' in data
        ? {
            category:
              data.category === null ||
              data.category === undefined ||
              data.category.trim() === ''
                ? null
                : data.category.trim(),
          }
        : {}),
    },
    include: templateInclude,
  });
}

export async function deleteTemplateForOwner(templateId: string, ownerId: string) {
  const existing = await prisma.taskTemplate.findFirst({
    where: { id: templateId, userId: ownerId },
  });
  if (!existing) {
    throw new HttpError(404, 'Template not found');
  }

  await prisma.taskTemplate.delete({
    where: { id: templateId },
  });
}

export async function createTasksFromTemplateForUser(params: {
  templateId: string;
  actingUserId: string;
  count: number;
  assigneeIds?: string[];
}) {
  const { templateId, actingUserId, count, assigneeIds } = params;

  const tpl = await prisma.taskTemplate.findUnique({
    where: { id: templateId },
  });
  if (!tpl) {
    throw new HttpError(404, 'Template not found');
  }

  const created = [];
  for (let i = 0; i < count; i += 1) {
    const title =
      count > 1 ? `${tpl.title} (${i + 1}/${count})` : tpl.title;
    const task = await createTaskWithAssignees({
      userId: actingUserId,
      title,
      description: tpl.description,
      status: tpl.status,
      priority: tpl.priority,
      assigneeIds,
    });
    created.push(task);
  }

  return created;
}
