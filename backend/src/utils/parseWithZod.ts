import { z } from 'zod';
import { ValidationError } from '../types';

export function parseWithZod<S extends z.ZodType>(
  schema: S,
  data: unknown,
): z.output<S> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ValidationError(z.treeifyError(result.error));
  }
  return result.data;
}
