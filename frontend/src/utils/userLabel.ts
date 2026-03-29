import type { PublicUser } from '../types';

export function formatUserLabel(
  user: Pick<PublicUser, 'name' | 'username'>,
): string {
  const name = user.name?.trim();
  if (name) return name;
  return user.username;
}
