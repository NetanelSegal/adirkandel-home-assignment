import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV ?? 'development';

function readJwtSecret(): string {
  const s = process.env.JWT_SECRET?.trim();
  if (s) {
    if (NODE_ENV === 'production' && s.length < 32) {
      throw new Error(
        'JWT_SECRET must be at least 32 characters in production.',
      );
    }
    return s;
  }
  if (NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production.');
  }
  return 'dev-secret-change-me';
}

/** Use `env` in app code instead of `process.env`. */
export const env = {
  NODE_ENV,
  PORT: +(process.env.PORT || 5000),
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: readJwtSecret(),
} as const;
