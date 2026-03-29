import { Prisma } from '@prisma/client';
import { userPublicSelect } from './userPublicSelect';

export const taskListInclude = {
  user: { select: userPublicSelect },
  assignments: {
    include: {
      user: { select: userPublicSelect },
    },
  },
} satisfies Prisma.TaskInclude;

export const taskDetailInclude = {
  user: { select: userPublicSelect },
  assignments: {
    include: {
      user: { select: userPublicSelect },
    },
  },
  comments: {
    include: {
      user: { select: userPublicSelect },
    },
    orderBy: { createdAt: 'desc' as const },
  },
} satisfies Prisma.TaskInclude;
