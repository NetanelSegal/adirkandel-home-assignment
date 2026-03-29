import { Prisma } from '@prisma/client';
import { AppError, HttpError, ValidationError } from '../types';

/**
 * Turn unknown failures into an Error the global error middleware can render.
 * Prisma codes: https://www.prisma.io/docs/reference/api-reference/error-reference
 */
export function normalizeRouteError(err: unknown): Error {
  if (err instanceof AppError) {
    return err;
  }
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2025':
        return new HttpError(404, 'Record not found');
      case 'P2002':
        return new HttpError(409, 'A record with this value already exists');
      case 'P2003':
        return new HttpError(400, 'Invalid reference');
      default:
        return new HttpError(500, 'Internal server error');
    }
  }
  if (err instanceof Prisma.PrismaClientValidationError) {
    return new ValidationError({ reason: err.message }, 'Invalid data');
  }
  return err instanceof Error ? err : new Error(String(err));
}
