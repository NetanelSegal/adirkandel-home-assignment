import type { Request } from 'express';
import { TokenPayload } from './tokenPayload.types';

export interface AuthRequest extends Request {
  user?: TokenPayload;
}
