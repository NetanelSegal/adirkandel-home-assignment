import { useEffect, useMemo, useState } from 'react';
import type { ActivityEntityType, PublicUser } from '../types';
import { useActivity } from '../hooks/useActivity';
import { formatUserLabel } from '../utils/userLabel';
import {
  actionVisuals,
  entityPillClass,
  formatRelativeTime,
  humanizeAction,
  summarizeMetadata,
  userInitials,
} from './activityFeed/activityFeedUtils';

type ActivityFeedProps = {
  users: PublicUser[];
  /** Increment to refetch after mutations elsewhere (e.g. new task). */
  refreshToken?: number;
  /** `page` = full dashboard tab with taller scroll area; `sidebar` = compact panel. */
  layout?: 'sidebar' | 'page';
};

export function ActivityFeed({
  users,
  refreshToken = 0,
  layout = 'sidebar',
}: ActivityFeedProps) {
  const [openFilters, setOpenFilters] = useState(false);
  const [taskId, setTaskId] = useState('');
  const [userId, setUserId] = useState('');
  const [entityType, setEntityType] = useState<'' | ActivityEntityType>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const filters = useMemo(
    () => ({
      ...(taskId.trim() ? { taskId: taskId.trim() } : {}),
      ...(userId ? { userId } : {}),
      ...(entityType ? { entityType } : {}),
      ...(from ? { from: new Date(from).toISOString() } : {}),
      ...(to ? { to: new Date(to).toISOString() } : {}),
    }),
    [taskId, userId, entityType, from, to],
  );

  const {
    items,
    total,
    loading,
    loadingMore,
    error,
    refetch,
    loadMore,
    hasMore,
  } = useActivity(filters);

  useEffect(() => {
    if (refreshToken > 0) void refetch();
  }, [refreshToken, refetch]);

  const shellMaxHeight =
    layout === 'page'
      ? 'max-h-[min(85vh,48rem)]'
      : 'max-h-[min(70vh,32rem)]';

  return (
    <div
      className={`border border-gray-200 rounded-xl bg-white shadow-md flex flex-col ${shellMaxHeight}`}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-100 shrink-0">
        <h2 className="text-lg font-semibold text-gray-900">Audit log</h2>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setOpenFilters((v) => !v)}
            className="text-sm px-2 py-1 rounded-md border border-gray-200 hover:bg-gray-50"
          >
            Filters
          </button>
          <button
            type="button"
            onClick={() => void refetch()}
            className="text-sm px-2 py-1 rounded-md bg-slate-700 text-white hover:bg-slate-800"
          >
            Refresh
          </button>
        </div>
      </div>

      {openFilters && (
        <div className="px-4 py-3 border-b border-gray-100 grid gap-2 text-sm bg-gray-50">
          <label className="grid gap-1">
            <span className="text-gray-600">Task ID</span>
            <input
              className="border rounded px-2 py-1"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
              placeholder="Filter by task id"
            />
          </label>
          <label className="grid gap-1">
            <span className="text-gray-600">Actor</span>
            <select
              className="border rounded px-2 py-1"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            >
              <option value="">Anyone</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {formatUserLabel(u)}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1">
            <span className="text-gray-600">Entity</span>
            <select
              className="border rounded px-2 py-1"
              value={entityType}
              onChange={(e) =>
                setEntityType(e.target.value as typeof entityType)
              }
            >
              <option value="">All</option>
              <option value="TASK">Task</option>
              <option value="COMMENT">Comment</option>
              <option value="ASSIGNMENT">Assignment</option>
            </select>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="grid gap-1">
              <span className="text-gray-600">From</span>
              <input
                type="datetime-local"
                className="border rounded px-2 py-1"
                value={from}
                onChange={(e) => setFrom(e.target.value)}
              />
            </label>
            <label className="grid gap-1">
              <span className="text-gray-600">To</span>
              <input
                type="datetime-local"
                className="border rounded px-2 py-1"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
            </label>
          </div>
        </div>
      )}

      <div className="px-4 py-2 text-xs text-gray-500 border-b border-gray-100 shrink-0 flex flex-wrap items-center justify-between gap-2">
        <span>
          {total} event{total === 1 ? '' : 's'}
          {total > 0 && (
            <span className="text-gray-400">
              {' '}
              · showing {items.length}
            </span>
          )}
        </span>
        {hasMore && (
          <button
            type="button"
            disabled={loadingMore}
            onClick={() => void loadMore()}
            className="text-slate-700 font-medium hover:underline disabled:opacity-50"
          >
            {loadingMore ? 'Loading…' : 'Load more'}
          </button>
        )}
      </div>

      <div className="overflow-y-auto flex-1 px-4 py-3">
        {error && (
          <p className="text-sm text-red-600 mb-2" role="alert">
            {error}
          </p>
        )}
        {loading && items.length === 0 ? (
          <p className="text-sm text-gray-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-500">No activity yet.</p>
        ) : (
          <ul className="space-y-4 list-none m-0 p-0">
            {items.map((entry) => {
              const meta = summarizeMetadata(entry);
              const visuals = actionVisuals(entry.action);
              const absTime = new Date(entry.createdAt).toLocaleString();
              return (
                <li
                  key={entry.id}
                  className={`rounded-xl border border-gray-100 bg-white shadow-sm pl-1 pr-4 py-3 border-l-4 ${visuals.border}`}
                >
                  <div className="flex gap-3 items-start">
                    <div
                      className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-700 ring-2 ring-offset-2 ring-offset-white ${visuals.avatarRing}`}
                      aria-hidden
                    >
                      {userInitials(entry.user)}
                    </div>
                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 gap-y-1">
                        <span className="font-semibold text-gray-900">
                          {formatUserLabel(entry.user)}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${visuals.actionPill}`}
                        >
                          {humanizeAction(entry.action)}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${entityPillClass(entry.entityType)}`}
                        >
                          {entry.entityType}
                        </span>
                        <time
                          className="ml-auto text-xs text-gray-500 tabular-nums"
                          dateTime={entry.createdAt}
                          title={absTime}
                        >
                          {formatRelativeTime(entry.createdAt)}
                        </time>
                      </div>
                      {entry.taskId && (
                        <p className="text-xs text-gray-500 font-mono truncate">
                          Task <span className="text-gray-700">{entry.taskId}</span>
                        </p>
                      )}
                      {meta && (
                        <div className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700 break-words border border-gray-100">
                          {meta}
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
