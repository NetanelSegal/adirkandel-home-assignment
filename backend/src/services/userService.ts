import { prisma } from '../lib/prisma';
import { HttpError } from '../types';
import { userPublicSelect } from './userPublicSelect';

export async function listUsersPublic() {
  return prisma.user.findMany({
    select: userPublicSelect,
    orderBy: { username: 'asc' },
  });
}

/** Ensures every id exists. Throws HttpError 400 if any are unknown or duplicate count mismatch. */
export async function assertUserIdsExist(userIds: string[]): Promise<void> {
  if (userIds.length === 0) return;

  const found = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true },
  });

  if (found.length !== userIds.length) {
    throw new HttpError(400, 'One or more assignee ids are invalid');
  }
}

export async function findUserConflictingRegister(email: string, username: string) {
  return prisma.user.findFirst({
    where: {
      OR: [{ email }, { username }],
    },
  });
}

export async function createUserRecord(data: {
  email: string;
  username: string;
  password: string;
  name?: string | null;
}) {
  return prisma.user.create({ data });
}

export async function findUserByEmailWithPassword(email: string) {
  return prisma.user.findFirst({
    where: { email },
  });
}

export async function findUserPublicById(id: string | undefined) {
  if (!id) return null;
  return prisma.user.findUnique({
    where: { id },
    select: userPublicSelect,
  });
}
