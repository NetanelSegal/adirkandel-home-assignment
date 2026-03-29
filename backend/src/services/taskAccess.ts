import type { Prisma } from '@prisma/client';

/** Tasks the user owns or is assigned to (for list filters). */
export function ownedOrAssignedWhere(userId: string): Prisma.TaskWhereInput {
  return {
    OR: [{ userId }, { assignments: { some: { userId } } }],
  };
}

export function taskIdAccessibleWhere(
  taskId: string,
  userId: string,
): Prisma.TaskWhereInput {
  return {
    AND: [
      { id: taskId },
      {
        OR: [{ userId }, { assignments: { some: { userId } } }],
      },
    ],
  };
}
