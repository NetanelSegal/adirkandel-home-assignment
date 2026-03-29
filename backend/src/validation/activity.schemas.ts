import { z } from 'zod';

const activityEntitySchema = z.enum(['TASK', 'COMMENT', 'ASSIGNMENT']);

export const activityListQuerySchema = z.object({
  taskId: z.string().min(1).optional(),
  userId: z.string().min(1).optional(),
  entityType: activityEntitySchema.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});
