import { useCallback, useEffect } from 'react';
import { api } from '../services/api';
import type { PublicUser } from '../types';
import { useApi } from './useApi';

export const useUsers = () => {
  const { data, loading, error, execute } = useApi<PublicUser[]>();

  const fetchUsers = useCallback(async () => {
    await execute(async () => {
      const res = await api.get<PublicUser[]>('/users');
      return Array.isArray(res) ? res : [];
    });
  }, [execute]);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  return {
    users: data ?? [],
    loading,
    error,
    refetch: fetchUsers,
  };
};
