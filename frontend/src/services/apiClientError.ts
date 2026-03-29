/** Thrown when the API returns a non-2xx JSON body (see backend errorHandler). */
export class ApiClientError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(params: { status: number; message: string; details?: unknown }) {
    super(params.message);
    this.name = 'ApiClientError';
    this.status = params.status;
    this.details = params.details;
  }
}
