import { NextFunction, Response, Request } from 'express';
import { AuthRequest, HttpError } from '../types';
import { verifyToken } from '../utils/jwt';
import { normalizeRouteError } from '../utils/normalizeRouteError';

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      throw new HttpError(401, 'Authentication required');
    }

    (req as AuthRequest).user = verifyToken(token);
    next();
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
