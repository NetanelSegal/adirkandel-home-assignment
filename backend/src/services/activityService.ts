import { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { HttpError } from '../types';
import { taskIdAccessibleWhere } from './taskAccess';
import { userPublicSelect } from './userPublicSelect';

export type ActivityAction = 'CREATED' | 'UPDATED' | 'DELETED';
export type ActivityEntityType = 'TASK' | 'COMMENT' | 'ASSIGNMENT';

/** Pass a transaction client so audit rows commit with the same unit of work as mutations. */
type ActivityDb = Prisma.TransactionClient | typeof prisma;

export async function logActivity(
  params: {
    action: ActivityAction;
    entityType: ActivityEntityType;
    entityId: string;
    userId: string;
    taskId?: string | null;
    metadata?: Prisma.InputJsonValue;
  },
  db: ActivityDb = prisma,
): Promise<void> {
  await db.activityLog.create({
    data: {
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      userId: params.userId,
      taskId: params.taskId ?? undefined,
      metadata: params.metadata ?? undefined,
    },
  });
}

/** Visibility: events on tasks the viewer owns or is assigned to, or any event where the viewer is the actor. */
function activityVisibilitySql(viewerId: string): Prisma.Sql {
  return Prisma.sql`(
    al."userId" = ${viewerId}
    OR (
      al."taskId" IS NOT NULL
      AND EXISTS (
        SELECT 1 FROM "Task" t
        WHERE t.id = al."taskId"
        AND (
          t."userId" = ${viewerId}
          OR EXISTS (
            SELECT 1 FROM "TaskAssignment" ta
            WHERE ta."taskId" = t.id AND ta."userId" = ${viewerId}
          )
        )
      )
    )
  )`;
}

export async function listActivitiesForViewer(params: {
  viewerId: string;
  taskId?: string;
  filterUserId?: string;
  entityType?: ActivityEntityType;
  from?: Date;
  to?: Date;
  limit: number;
  offset: number;
}) {
  const {
    viewerId,
    taskId,
    filterUserId,
    entityType,
    from,
    to,
    limit,
    offset,
  } = params;

  if (taskId !== undefined && taskId !== '') {
    const canSee = await prisma.task.findFirst({
      where: taskIdAccessibleWhere(taskId, viewerId),
      select: { id: true },
    });
    if (!canSee) {
      throw new HttpError(404, 'Task not found');
    }
  }

  const extraFilters: Prisma.Sql[] = [activityVisibilitySql(viewerId)];
  if (taskId) {
    extraFilters.push(Prisma.sql`al."taskId" = ${taskId}`);
  }
  if (filterUserId) {
    extraFilters.push(Prisma.sql`al."userId" = ${filterUserId}`);
  }
  if (entityType) {
    extraFilters.push(Prisma.sql`al."entityType" = ${entityType}`);
  }
  if (from !== undefined) {
    extraFilters.push(Prisma.sql`al."createdAt" >= ${from}`);
  }
  if (to !== undefined) {
    extraFilters.push(Prisma.sql`al."createdAt" <= ${to}`);
  }

  const whereClause = Prisma.join(extraFilters, ' AND ');

  const idRows = await prisma.$queryRaw<{ id: string }[]>(Prisma.sql`
    SELECT al.id
    FROM "ActivityLog" al
    WHERE ${whereClause}
    ORDER BY al."createdAt" DESC
    LIMIT ${limit} OFFSET ${offset}
  `);

  const countRows = await prisma.$queryRaw<{ count: bigint }[]>(Prisma.sql`
    SELECT COUNT(*)::bigint AS count
    FROM "ActivityLog" al
    WHERE ${whereClause}
  `);

  const total = Number(countRows[0]?.count ?? 0);
  const ids = idRows.map((r) => r.id);

  if (ids.length === 0) {
    return { items: [], total };
  }

  const unordered = await prisma.activityLog.findMany({
    where: { id: { in: ids } },
    include: {
      user: { select: userPublicSelect },
    },
  });

  const byId = new Map(unordered.map((row) => [row.id, row]));
  const items = ids.map((id) => byId.get(id)!).filter(Boolean);

  return { items, total };
}
