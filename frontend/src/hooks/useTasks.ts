import { useCallback, useEffect } from 'react';
import { api } from '../services/api';
import type { Task, TaskCreateBody, TaskUpdateBody } from '../types';
import { useApi } from './useApi';

export const useTasks = (filters?: Record<string, string>) => {
  const {
    data: tasks,
    loading,
    error,
    execute,
    setData,
  } = useApi<Task[]>();

  const fetchTasks = useCallback(async () => {
    await execute(async () => {
      const queryParams = new URLSearchParams(filters || {}).toString();
      const suffix = queryParams ? `?${queryParams}` : '';
      const res = await api.get<Task[]>(`/tasks${suffix}`);
      return Array.isArray(res) ? res : [];
    });
  }, [execute, filters]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const createTask = async (taskData: TaskCreateBody) => {
    const newTask = await api.post<Task>('/tasks', taskData);
    setData((prev) => [...(prev ?? []), newTask]);
    return newTask;
  };

  const updateTask = async (id: string, taskData: TaskUpdateBody) => {
    const updatedTask = await api.put<Task>(`/tasks/${id}`, taskData);
    setData((prev) =>
      (prev ?? []).map((task) => (task.id === id ? updatedTask : task)),
    );
    return updatedTask;
  };

  const deleteTask = async (id: string) => {
    await api.delete(`/tasks/${id}`);
    setData((prev) => (prev ?? []).filter((task) => task.id !== id));
  };

  return {
    tasks: tasks ?? [],
    loading,
    error,
    createTask,
    updateTask,
    deleteTask,
    refetch: fetchTasks,
  };
};
