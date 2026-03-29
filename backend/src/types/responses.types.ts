/** Common JSON body for API error responses. */
export type ApiErrorBody = {
  error: string;
  details?: Record<string, unknown>;
  /** Set in non-production for `AppError` subclasses when using `errorHandler`. */
  source?: string;
};