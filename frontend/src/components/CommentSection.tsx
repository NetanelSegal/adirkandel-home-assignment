import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { api } from '../services/api';
import type { Comment } from '../types';
import { useApi } from '../hooks/useApi';
import { formatUserLabel } from '../utils/userLabel';

type CommentSectionProps = {
  taskId: string;
  taskOwnerId: string;
  currentUserId: string;
  onCommentsChanged?: () => void;
};

export function CommentSection({
  taskId,
  taskOwnerId,
  currentUserId,
  onCommentsChanged,
}: CommentSectionProps) {
  const {
    data: comments,
    loading,
    error: loadError,
    execute: loadComments,
    setData: setComments,
  } = useApi<Comment[]>();
  const postApi = useApi<Comment>();
  const deleteApi = useApi<boolean>();

  const [draft, setDraft] = useState('');
  const [deleteBusyId, setDeleteBusyId] = useState<string | null>(null);

  const fetchComments = useCallback(async () => {
    await loadComments(async () => {
      const data = await api.get<Comment[]>(`/comments?taskId=${taskId}`);
      return Array.isArray(data) ? data : [];
    });
  }, [loadComments, taskId]);

  useEffect(() => {
    void fetchComments();
  }, [fetchComments]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;

    const created = await postApi.execute(async () =>
      api.post<Comment>('/comments', { taskId, content: trimmed }),
    );
    if (created) {
      setDraft('');
      setComments((prev) => [created, ...(prev ?? [])]);
      onCommentsChanged?.();
    }
  };

  const handleDelete = async (commentId: string) => {
    setDeleteBusyId(commentId);
    const ok = await deleteApi.execute(async () => {
      await api.delete(`/comments/${commentId}`);
      return true;
    });
    setDeleteBusyId(null);
    if (ok) {
      setComments((prev) => (prev ?? []).filter((c) => c.id !== commentId));
      onCommentsChanged?.();
    }
  };

  const list = comments ?? [];
  const formError = loadError ?? postApi.error ?? deleteApi.error;

  const canDelete = (comment: Comment) =>
    comment.userId === currentUserId || taskOwnerId === currentUserId;

  return (
    <div className="mt-6 pt-4 border-t border-gray-200">
      <h4 className="text-sm font-semibold text-gray-800 mb-3">Comments</h4>
      {formError && (
        <p className="mb-3 text-sm text-red-600" role="alert">
          {formError}
        </p>
      )}
      <form onSubmit={handleSubmit} className="mb-4 space-y-2">
        <label htmlFor={`comment-draft-${taskId}`} className="sr-only">
          New comment
        </label>
        <textarea
          id={`comment-draft-${taskId}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Write a comment…"
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          disabled={postApi.loading}
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={postApi.loading || !draft.trim()}
            className="px-4 py-2 text-sm bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {postApi.loading ? 'Posting…' : 'Add comment'}
          </button>
        </div>
      </form>
      {loading ? (
        <p className="text-sm text-gray-500">Loading comments…</p>
      ) : list.length === 0 ? (
        <p className="text-sm text-gray-500">No comments yet.</p>
      ) : (
        <ul className="space-y-3 list-none p-0 m-0">
          {list.map((comment) => (
            <li
              key={comment.id}
              className="border border-gray-100 rounded-lg p-3 bg-white shadow-sm"
            >
              <div className="flex items-start justify-between gap-2 mb-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-medium text-sm text-gray-900 truncate">
                    {comment.user
                      ? formatUserLabel(comment.user)
                      : 'Unknown'}
                  </span>
                  <span className="text-xs text-gray-500 shrink-0">
                    {new Date(comment.createdAt).toLocaleString()}
                  </span>
                </div>
                {canDelete(comment) && (
                  <button
                    type="button"
                    onClick={() => handleDelete(comment.id)}
                    disabled={deleteBusyId === comment.id}
                    className="text-xs px-2 py-1 text-red-600 hover:bg-red-50 rounded disabled:opacity-50"
                  >
                    {deleteBusyId === comment.id ? '…' : 'Delete'}
                  </button>
                )}
              </div>
              <p className="text-sm text-gray-700 whitespace-pre-wrap break-words">
                {comment.content}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
