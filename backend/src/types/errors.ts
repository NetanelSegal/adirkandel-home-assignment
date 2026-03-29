export class AppError extends Error {
  statusCode: number;
  source: string;

  constructor(
    message: string = 'Internal server error',
    statusCode: number = 500,
    name: string = 'AppError',
    source: string = 'Unknown',
  ) {
    super(message);
    this.statusCode = statusCode;
    this.source = source;
    this.name = name;

    Error.captureStackTrace(this, this.constructor);
  }
}

/** Operational HTTP error with a stable message for clients. */
export class HttpError extends AppError {
  constructor(statusCode: number, message: string) {
    super(message, statusCode, HttpError.name, 'HTTP');
  }
}

export class ValidationError extends AppError {
  /** Zod `z.treeifyError` payload (JSON-safe tree). */
  errorDetails: unknown;

  constructor(errorDetails: unknown = {}, message: string = 'Validation failed') {
    super(message, 422, ValidationError.name, 'Validation');
    this.errorDetails = errorDetails;
  }
}
