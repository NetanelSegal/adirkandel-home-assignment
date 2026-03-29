import jwt from 'jsonwebtoken';
import { env } from '../env';
import { HttpError, type TokenPayload } from '../types';

export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: '7d',
  });
}

export function verifyToken(token: string): TokenPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as TokenPayload;
    return decoded;
  } catch {
    throw new HttpError(401, 'Invalid or expired token');
  }
}
