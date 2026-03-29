import { ApiClientError } from '../services/apiClientError';
import { getErrorMessage } from './errorMessage';

export function isApiClientError(error: unknown): error is ApiClientError {
  return error instanceof ApiClientError;
}

/**
 * Walk the Zod v4 `treeifyError` shape and extract top-level field errors.
 *
 * Expected shape from backend:
 * ```
 * { errors: string[], properties?: Record<string, { errors: string[] }> }
 * ```
 */
export function fieldErrorsFromValidationDetails(
  details: unknown,
): Record<string, string> {
  if (details == null || typeof details !== 'object') return {};

  const tree = details as Record<string, unknown>;
  const properties = tree.properties;
  if (properties == null || typeof properties !== 'object') return {};

  const result: Record<string, string> = {};

  for (const [key, node] of Object.entries(
    properties as Record<string, unknown>,
  )) {
    if (node == null || typeof node !== 'object') continue;
    const { errors } = node as { errors?: unknown };
    if (!Array.isArray(errors) || errors.length === 0) continue;
    const first = errors[0];
    if (typeof first === 'string' && first.length > 0) {
      result[key] = first;
    }
  }

  return result;
}

export type FormApiError = {
  banner: string;
  fields: Record<string, string>;
};

export function summarizeFormApiError(
  error: unknown,
  fallback: string,
): FormApiError {
  if (isApiClientError(error) && error.status === 422) {
    const fields = fieldErrorsFromValidationDetails(error.details);
    if (Object.keys(fields).length > 0) {
      return {
        banner: error.message || 'Please fix the fields below.',
        fields,
      };
    }
  }

  return { banner: getErrorMessage(error, fallback), fields: {} };
}
