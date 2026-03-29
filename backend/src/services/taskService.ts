import { Prisma, type TaskPriority, type TaskStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { HttpError } from '../types';
import { logActivity } from './activityService';
import { ownedOrAssignedWhere, taskIdAccessibleWhere } from './taskAccess';
import { taskDetailInclude, taskListInclude } from './taskIncludes';
import { assertUserIdsExist } from './userService';

export async function findTasksForList(params: {
  userId: string;
  status?: TaskStatus;
  searchTerm?: string;
}) {
  const { userId, status, searchTerm } = params;

  const where: Prisma.TaskWhereInput = {
    AND: [
      ownedOrAssignedWhere(userId),
      ...(status ? [{ status }] : []),
      ...(searchTerm
        ? [
            {
              OR: [
                {
                  title: {
                    contains: searchTerm,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
                {
                  description: {
                    contains: searchTerm,
                    mode: Prisma.QueryMode.insensitive,
                  },
                },
              ],
            },
          ]
        : []),
    ],
  };

  return prisma.task.findMany({
    where,
    include: taskListInclude,
  });
}

export async function createTaskWithAssignees(params: {
  userId: string;
  title: string;
  description?: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigneeIds?: string[];
}) {
  const { userId, title, description, status, priority, assigneeIds } = params;

  if (assigneeIds !== undefined) {
    await assertUserIdsExist(assigneeIds);
  }

  return prisma.$transaction(async (tx) => {
    const created = await tx.task.create({
      data: {
        title,
        description: description ?? undefined,
        status,
        priority,
        userId,
      },
    });

    if (assigneeIds && assigneeIds.length > 0) {
      await tx.taskAssignment.createMany({
        data: assigneeIds.map((assigneeUserId) => ({
          taskId: created.id,
          userId: assigneeUserId,
        })),
      });
    }

    const full = await tx.task.findFirstOrThrow({
      where: { id: created.id },
      include: taskListInclude,
    });

    await logActivity(
      {
        action: 'CREATED',
        entityType: 'TASK',
        entityId: full.id,
        userId,
        taskId: full.id,
      },
      tx,
    );
    if (assigneeIds && assigneeIds.length > 0) {
      await logActivity(
        {
          action: 'CREATED',
          entityType: 'ASSIGNMENT',
          entityId: full.id,
          userId,
          taskId: full.id,
          metadata: { assigneeIds } as Prisma.InputJsonValue,
        },
        tx,
      );
    }

    return full;
  });
}

export async function updateTaskWithAssignees(params: {
  taskId: string;
  actingUserId: string;
  data: Prisma.TaskUpdateInput;
  assigneeIdsProvided: boolean;
  assigneeIds: string[] | undefined;
}) {
  const {
    taskId,
    actingUserId,
    data,
    assigneeIdsProvided,
    assigneeIds,
  } = params;

  const existing = await prisma.task.findFirst({
    where: taskIdAccessibleWhere(taskId, actingUserId),
    select: {
      id: true,
      userId: true,
      title: true,
      description: true,
      status: true,
      priority: true,
      assignments: { select: { userId: true } },
    },
  });
  if (!existing) {
    throw new HttpError(404, 'Task not found');
  }

  if (assigneeIdsProvided) {
    if (existing.userId !== actingUserId) {
      throw new HttpError(403, 'Only the task owner can change assignees');
    }
    await assertUserIdsExist(assigneeIds ?? []);
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (Object.keys(data).length > 0) {
      await tx.task.update({
        where: { id: taskId },
        data,
      });
    }

    if (assigneeIdsProvided) {
      await tx.taskAssignment.deleteMany({ where: { taskId } });
      const ids = assigneeIds ?? [];
      if (ids.length > 0) {
        await tx.taskAssignment.createMany({
          data: ids.map((assigneeUserId) => ({
            taskId,
            userId: assigneeUserId,
          })),
        });
      }
    }

    const upd = await tx.task.findFirstOrThrow({
      where: { id: taskId },
      include: taskListInclude,
    });

    const changes: Array<{ field: string; from: unknown; to: unknown }> = [];
    if (upd.title !== existing.title) {
      changes.push({ field: 'title', from: existing.title, to: upd.title });
    }
    if (upd.description !== existing.description) {
      changes.push({
        field: 'description',
        from: existing.description,
        to: upd.description,
      });
    }
    if (upd.status !== existing.status) {
      changes.push({
        field: 'status',
        from: existing.status,
        to: upd.status,
      });
    }
    if (upd.priority !== existing.priority) {
      changes.push({
        field: 'priority',
        from: existing.priority,
        to: upd.priority,
      });
    }
    let assigneeChange:
      | { from: string[]; to: string[] }
      | undefined;
    if (assigneeIdsProvided) {
      const beforeIds = [...existing.assignments.map((a) => a.userId)].sort();
      const afterIds = [
        ...upd.assignments.map((a: { userId: string }) => a.userId),
      ].sort();
      if (beforeIds.join(',') !== afterIds.join(',')) {
        assigneeChange = { from: beforeIds, to: afterIds };
      }
    }

    if (changes.length > 0) {
      await logActivity(
        {
          action: 'UPDATED',
          entityType: 'TASK',
          entityId: taskId,
          userId: actingUserId,
          taskId,
          metadata: { changes } as Prisma.InputJsonValue,
        },
        tx,
      );
    }

    if (assigneeChange) {
      await logActivity(
        {
          action: 'UPDATED',
          entityType: 'ASSIGNMENT',
          entityId: taskId,
          userId: actingUserId,
          taskId,
          metadata: assigneeChange as Prisma.InputJsonValue,
        },
        tx,
      );
    }

    return upd;
  });

  return updated;
}

export async function deleteTaskByIdForUser(taskId: string, userId: string) {
  const accessible = await prisma.task.findFirst({
    where: taskIdAccessibleWhere(taskId, userId),
  });
  if (!accessible) {
    throw new HttpError(404, 'Task not found');
  }

  await prisma.$transaction(async (tx) => {
    await logActivity(
      {
        action: 'DELETED',
        entityType: 'TASK',
        entityId: taskId,
        userId,
        taskId,
        metadata: { title: accessible.title },
      },
      tx,
    );
    await tx.comment.deleteMany({ where: { taskId } });
    await tx.taskAssignment.deleteMany({ where: { taskId } });
    await tx.taskTag.deleteMany({ where: { taskId } });
    await tx.task.delete({ where: { id: taskId } });
  });
}

export async function findTaskDetailForUser(taskId: string, userId: string) {
  const task = await prisma.task.findFirst({
    where: taskIdAccessibleWhere(taskId, userId),
    include: taskDetailInclude,
  });

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  return task;
}
