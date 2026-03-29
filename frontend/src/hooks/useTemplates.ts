import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import type {
  CreateTasksFromTemplateBody,
  Task,
  TaskTemplate,
  TaskTemplateCreateBody,
  TaskTemplateUpdateBody,
} from '../types';
import { useApi } from './useApi';

export function useTemplates(categoryFilter?: string) {
  const [category, setCategory] = useState(categoryFilter ?? '');
  const { data, loading, error, execute } = useApi<TaskTemplate[]>();

  const qs = useCallback(() => {
    const c = category.trim();
    return c ? `?category=${encodeURIComponent(c)}` : '';
  }, [category]);

  const refetch = useCallback(async () => {
    await execute(async () => {
      const list = await api.get<TaskTemplate[]>(`/templates${qs()}`);
      return Array.isArray(list) ? list : [];
    });
  }, [execute, qs]);

  useEffect(() => {
    void refetch();
  }, [refetch]);

  const createTemplate = async (body: TaskTemplateCreateBody) => {
    const created = await api.post<TaskTemplate>('/templates', body);
    await refetch();
    return created;
  };

  const updateTemplate = async (id: string, body: TaskTemplateUpdateBody) => {
    const updated = await api.put<TaskTemplate>(`/templates/${id}`, body);
    await refetch();
    return updated;
  };

  const deleteTemplate = async (id: string) => {
    await api.delete(`/templates/${id}`);
    await refetch();
  };

  const createTasksFromTemplate = async (
    id: string,
    body: CreateTasksFromTemplateBody,
  ) => {
    const tasks = await api.post<Task[]>(`/templates/${id}/create-tasks`, body);
    await refetch();
    return tasks;
  };

  return {
    templates: data ?? [],
    loading,
    error,
    category,
    setCategory,
    refetch,
    createTemplate,
    updateTemplate,
    deleteTemplate,
    createTasksFromTemplate,
  };
}
