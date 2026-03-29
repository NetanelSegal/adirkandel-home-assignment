import { prisma } from '../lib/prisma';
import { HttpError } from '../types';
import { logActivity } from './activityService';
import { taskIdAccessibleWhere } from './taskAccess';
import { userPublicSelect } from './userPublicSelect';

const commentUserInclude = {
  user: { select: userPublicSelect },
} as const;

export async function createCommentForTask(params: {
  taskId: string;
  userId: string;
  content: string;
}) {
  const { taskId, userId, content } = params;

  const task = await prisma.task.findFirst({
    where: taskIdAccessibleWhere(taskId, userId),
    select: { id: true },
  });
  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  return prisma.$transaction(async (tx) => {
    const comment = await tx.comment.create({
      data: {
        content,
        taskId,
        userId,
      },
      include: commentUserInclude,
    });

    await logActivity(
      {
        action: 'CREATED',
        entityType: 'COMMENT',
        entityId: comment.id,
        userId,
        taskId,
      },
      tx,
    );

    return comment;
  });
}

export async function listCommentsForTask(taskId: string, userId: string) {
  const task = await prisma.task.findFirst({
    where: taskIdAccessibleWhere(taskId, userId),
    select: { id: true },
  });

  if (!task) {
    throw new HttpError(404, 'Task not found');
  }

  return prisma.comment.findMany({
    where: { taskId },
    orderBy: {
      createdAt: 'desc',
    },
    include: {
      user: {
        select: userPublicSelect,
      },
    },
  });
}

export async function deleteCommentIfAllowed(commentId: string, userId: string) {
  const comment = await prisma.comment.findUnique({
    where: { id: commentId },
    include: {
      task: { select: { userId: true } },
    },
  });

  if (!comment) {
    throw new HttpError(404, 'Comment not found');
  }

  const isAuthor = comment.userId === userId;
  const isTaskOwner = comment.task.userId === userId;
  if (!isAuthor && !isTaskOwner) {
    throw new HttpError(403, 'Forbidden');
  }

  await prisma.$transaction(async (tx) => {
    await logActivity(
      {
        action: 'DELETED',
        entityType: 'COMMENT',
        entityId: commentId,
        userId,
        taskId: comment.taskId,
        metadata: { contentPreview: comment.content.slice(0, 120) },
      },
      tx,
    );

    await tx.comment.delete({
      where: { id: commentId },
    });
  });
}
