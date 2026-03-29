import { z } from 'zod';

const taskStatusSchema = z.enum(['TODO', 'IN_PROGRESS', 'DONE']);
const taskPrioritySchema = z.enum(['LOW', 'MEDIUM', 'HIGH']);

const assigneeIdsField = z
  .array(z.string().min(1))
  .max(50)
  .transform((ids) => [...new Set(ids)]);

export const taskListQuerySchema = z.object({
  search: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
});

export const createTaskBodySchema = z
  .object({
    title: z.string().min(1).max(500),
    description: z.string().max(10_000).optional().nullable(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeIds: assigneeIdsField.optional(),
  })
  .strict();

export const updateTaskBodySchema = z
  .object({
    title: z.string().min(1).max(500).optional(),
    description: z.string().max(10_000).optional().nullable(),
    status: taskStatusSchema.optional(),
    priority: taskPrioritySchema.optional(),
    assigneeIds: assigneeIdsField.optional(),
  })
  .strict();
