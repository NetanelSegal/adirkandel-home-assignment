import { z } from 'zod';

const assigneeIdsField = z
  .array(z.string().min(1))
  .max(50)
  .transform((ids) => [...new Set(ids)]);

export const templateListQuerySchema = z.object({
  category: z.string().max(200).optional(),
});

export const createTemplateBodySchema = z
  .object({
    title: z.string().min(1).max(500),
    description: z.string().max(10_000).optional().nullable(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    category: z.string().max(200).optional().nullable(),
  })
  .strict();

export const updateTemplateBodySchema = z
  .object({
    title: z.string().min(1).max(500).optional(),
    description: z.string().max(10_000).optional().nullable(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    category: z.string().max(200).optional().nullable(),
  })
  .strict();

export const createTasksFromTemplateBodySchema = z
  .object({
    count: z.coerce.number().int().min(1).max(50).optional().default(1),
    assigneeIds: assigneeIdsField.optional(),
  })
  .strict();
