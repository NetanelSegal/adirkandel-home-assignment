import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api';
import { getErrorMessage } from '../utils/errorMessage';
import type {
  ActivityFilters,
  ActivityListResponse,
  ActivityLogEntry,
} from '../types';

const DEFAULT_LIMIT = 50;

function buildQueryString(
  filters: ActivityFilters,
  limit: number,
  offset: number,
): string {
  const p = new URLSearchParams();
  if (filters.taskId) p.set('taskId', filters.taskId);
  if (filters.userId) p.set('userId', filters.userId);
  if (filters.entityType) p.set('entityType', filters.entityType);
  if (filters.from) p.set('from', filters.from);
  if (filters.to) p.set('to', filters.to);
  p.set('limit', String(limit));
  p.set('offset', String(offset));
  return p.toString();
}

export function useActivity(filters: ActivityFilters = {}) {
  const limit = filters.limit ?? DEFAULT_LIMIT;
  const [items, setItems] = useState<ActivityLogEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const filterKey = useMemo(
    () =>
      JSON.stringify({
        taskId: filters.taskId ?? '',
        userId: filters.userId ?? '',
        entityType: filters.entityType ?? '',
        from: filters.from ?? '',
        to: filters.to ?? '',
        limit,
      }),
    [
      filters.taskId,
      filters.userId,
      filters.entityType,
      filters.from,
      filters.to,
      limit,
    ],
  );

  const fetchPage = useCallback(
    async (
      offset: number,
      append: boolean,
    ): Promise<ActivityListResponse | null> => {
      const f = filtersRef.current;
      const qs = buildQueryString(f, limit, offset);
      const res = await api.get<ActivityListResponse>(`/activity?${qs}`);
      setTotal(res.total);
      setItems((prev) => (append ? [...prev, ...res.items] : res.items));
      return res;
    },
    [limit],
  );

  useEffect(() => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    void fetchPage(0, false)
      .catch((e: unknown) => {
        const message = getErrorMessage(e);
        if (requestId.current === id) {
          setError(message);
          setItems([]);
          setTotal(0);
        }
      })
      .finally(() => {
        if (requestId.current === id) {
          setLoading(false);
        }
      });
  }, [filterKey, fetchPage]);

  const refetch = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      await fetchPage(0, false);
    } catch (e: unknown) {
      const message = getErrorMessage(e);
      if (requestId.current === id) {
        setError(message);
        setItems([]);
        setTotal(0);
      }
    } finally {
      if (requestId.current === id) {
        setLoading(false);
      }
    }
  }, [fetchPage]);

  const loadMore = useCallback(async () => {
    if (loadingMore || items.length >= total) return;
    const offset = items.length;
    setLoadingMore(true);
    setError(null);
    try {
      await fetchPage(offset, true);
    } catch (e: unknown) {
      setError(getErrorMessage(e));
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, items.length, total, fetchPage]);

  return {
    items,
    total,
    limit,
    loading,
    loadingMore,
    error,
    refetch,
    loadMore,
    hasMore: items.length < total,
  };
}
