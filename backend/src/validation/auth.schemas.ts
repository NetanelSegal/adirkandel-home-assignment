import { z } from 'zod';

export const registerBodySchema = z
  .object({
    email: z.email(),
    username: z.string().min(2).max(50).trim(),
    password: z.string().min(6).max(200),
    name: z.string().max(200).optional().nullable(),
  })
  .strict();

export const loginBodySchema = z
  .object({
    email: z.email(),
    password: z.string().min(1).max(200),
  })
  .strict();
