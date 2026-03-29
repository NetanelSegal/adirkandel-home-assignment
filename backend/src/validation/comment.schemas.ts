import { z } from 'zod';

export const commentCreateBodySchema = z.object({
  taskId: z.string().min(1),
  content: z
    .string()
    .max(10_000)
    .transform((s) => s.trim())
    .pipe(z.string().min(1, 'content is required')),
});

export const commentListQuerySchema = z.object({
  taskId: z.string().min(1),
});
