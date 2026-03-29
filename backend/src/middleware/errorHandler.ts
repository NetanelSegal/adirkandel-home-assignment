import type { ErrorRequestHandler } from 'express';
import { env } from '../env';
import { AppError, ValidationError } from '../types';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (res.headersSent) return;

  if (err instanceof ValidationError) {
    res.status(err.statusCode).json({
      error: err.message,
      details: err.errorDetails,
      ...(env.NODE_ENV !== 'production' ? { source: err.source } : {}),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(env.NODE_ENV !== 'production' ? { source: err.source } : {}),
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Internal server error' });
};
