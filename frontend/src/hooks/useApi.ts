import { useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { getErrorMessage } from '../utils/errorMessage';

type UseApiResult<T> = {
  data: T | null;
  loading: boolean;
  error: string | null;
  /** Runs `fn`; on success sets `data` and clears `error`. On failure sets `error` and clears `data`. */
  execute: (fn: () => Promise<T>) => Promise<T | null>;
  setData: Dispatch<SetStateAction<T | null>>;
  reset: () => void;
};

/**
 * Shared async state for API calls: loading, error, and optional result `data`.
 */
export function useApi<T>(): UseApiResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const execute = useCallback(async (fn: () => Promise<T>): Promise<T | null> => {
    setLoading(true);
    setError(null);
    try {
      const result = await fn();
      setData(result);
      return result;
    } catch (e: unknown) {
      setError(getErrorMessage(e));
      setData(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, execute, setData, reset };
}
