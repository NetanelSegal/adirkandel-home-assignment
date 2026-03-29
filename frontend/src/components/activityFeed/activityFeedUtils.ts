import type {
  ActivityEntityType,
  ActivityLogEntry,
  PublicUser,
} from '../../types';
import { formatUserLabel } from '../../utils/userLabel';

export function userInitials(u: PublicUser): string {
  const name = formatUserLabel(u);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (
      parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
    ).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function humanizeAction(action: string): string {
  const map: Record<string, string> = {
    CREATED: 'Created',
    UPDATED: 'Updated',
    DELETED: 'Deleted',
  };
  return map[action] ?? action;
}

export function actionVisuals(action: string): {
  border: string;
  actionPill: string;
  avatarRing: string;
} {
  switch (action) {
    case 'CREATED':
      return {
        border: 'border-l-emerald-500',
        actionPill:
          'border border-emerald-200 bg-emerald-50 text-emerald-900',
        avatarRing: 'ring-emerald-200',
      };
    case 'UPDATED':
      return {
        border: 'border-l-sky-500',
        actionPill: 'border border-sky-200 bg-sky-50 text-sky-900',
        avatarRing: 'ring-sky-200',
      };
    case 'DELETED':
      return {
        border: 'border-l-rose-500',
        actionPill: 'border border-rose-200 bg-rose-50 text-rose-900',
        avatarRing: 'ring-rose-200',
      };
    default:
      return {
        border: 'border-l-slate-400',
        actionPill: 'border border-slate-200 bg-slate-50 text-slate-800',
        avatarRing: 'ring-slate-200',
      };
  }
}

export function entityPillClass(entityType: ActivityEntityType | string): string {
  switch (entityType) {
    case 'TASK':
      return 'border border-violet-200 bg-violet-50 text-violet-900';
    case 'COMMENT':
      return 'border border-amber-200 bg-amber-50 text-amber-950';
    case 'ASSIGNMENT':
      return 'border border-indigo-200 bg-indigo-50 text-indigo-900';
    default:
      return 'border border-gray-200 bg-gray-50 text-gray-800';
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
  const abs = Math.abs(diffMs);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const month = 30 * day;
  const year = 365 * day;
  if (abs < minute) {
    return rtf.format(Math.round(diffMs / 1000), 'second');
  }
  if (abs < hour) {
    return rtf.format(Math.round(diffMs / minute), 'minute');
  }
  if (abs < day) {
    return rtf.format(Math.round(diffMs / hour), 'hour');
  }
  if (abs < month) {
    return rtf.format(Math.round(diffMs / day), 'day');
  }
  if (abs < year) {
    return rtf.format(Math.round(diffMs / month), 'month');
  }
  return rtf.format(Math.round(diffMs / year), 'year');
}

export function summarizeMetadata(entry: ActivityLogEntry): string {
  const raw = entry.metadata;
  if (raw === null || typeof raw !== 'object') return '';
  const o = raw as Record<string, unknown>;
  if (
    entry.entityType === 'ASSIGNMENT' &&
    Array.isArray(o.from) &&
    Array.isArray(o.to)
  ) {
    return `assignees: ${(o.from as unknown[]).length} → ${(o.to as unknown[]).length}`;
  }
  if (
    entry.entityType === 'ASSIGNMENT' &&
    entry.action === 'CREATED' &&
    Array.isArray(o.assigneeIds)
  ) {
    return `assignees: ${(o.assigneeIds as unknown[]).length}`;
  }
  if (Array.isArray(o.changes)) {
    const parts = (o.changes as { field?: string; to?: unknown }[])
      .map((c) => (c.field ? `${c.field} → ${JSON.stringify(c.to)}` : ''))
      .filter(Boolean);
    return parts.join('; ');
  }
  if (typeof o.title === 'string' && entry.action === 'DELETED') {
    return `title: ${o.title}`;
  }
  if (o.assigneeIds && Array.isArray(o.assigneeIds)) {
    return `assignees: ${(o.assigneeIds as string[]).length}`;
  }
  return '';
}
