import { NextFunction, Response, Request } from 'express';
import { getMeUser, loginUser, registerUser } from '../services/authService';
import { normalizeRouteError } from '../utils/normalizeRouteError';
import { parseWithZod } from '../utils/parseWithZod';
import { loginBodySchema, registerBodySchema } from '../validation';
import { AuthRequest } from '../types';

export const register = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, username, password, name } = parseWithZod(
      registerBodySchema,
      req.body,
    );

    const result = await registerUser({ email, username, password, name });

    res.status(201).json(result);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const login = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { email, password } = parseWithZod(loginBodySchema, req.body);

    const result = await loginUser({ email, password });

    res.json(result);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};

export const getMe = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
) => {
  try {
    const userId = req.user?.userId;

    const result = await getMeUser(userId);

    res.json(result);
  } catch (error) {
    next(normalizeRouteError(error));
  }
};
