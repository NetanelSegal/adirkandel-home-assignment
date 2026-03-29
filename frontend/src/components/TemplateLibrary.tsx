import { useState, type FormEvent } from 'react';
import type { PublicUser, TaskTemplate } from '../types';
import { AssigneePicker } from './AssigneePicker';
import { getErrorMessage } from '../utils/errorMessage';

type TemplateLibraryProps = {
  templates: TaskTemplate[];
  loading: boolean;
  error: string | null;
  category: string;
  setCategory: (value: string) => void;
  currentUserId?: string;
  users: PublicUser[];
  createTemplate: (body: {
    title: string;
    description?: string | null;
    status?: string;
    priority?: string;
    category?: string | null;
  }) => Promise<unknown>;
  updateTemplate: (
    id: string,
    body: {
      title?: string;
      description?: string | null;
      status?: string;
      priority?: string;
      category?: string | null;
    },
  ) => Promise<unknown>;
  deleteTemplate: (id: string) => Promise<void>;
  createTasksFromTemplate: (
    id: string,
    body: { count?: number; assigneeIds?: string[] },
  ) => Promise<unknown>;
  onAfterCreateTasks: () => void | Promise<void>;
};

const byAuthor = (u: PublicUser) => u.name?.trim() || u.username;

export function TemplateLibrary({
  templates,
  loading,
  error,
  category,
  setCategory,
  currentUserId,
  users,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  createTasksFromTemplate,
  onAfterCreateTasks,
}: TemplateLibraryProps) {
  const [expandId, setExpandId] = useState<string | null>(null);
  const [bulkCount, setBulkCount] = useState(1);
  const [bulkAssignees, setBulkAssignees] = useState<string[]>([]);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCategory, setNewCategory] = useState('');
  const [editId, setEditId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    status: 'TODO',
    priority: 'MEDIUM',
    category: '',
  });

  const grouped = templates.reduce<Record<string, TaskTemplate[]>>((acc, t) => {
    const key = (t.category ?? '').trim() || 'Uncategorized';
    acc[key] ??= [];
    acc[key].push(t);
    return acc;
  }, {});

  const startEdit = (t: TaskTemplate) => {
    setEditId(t.id);
    setEditForm({
      title: t.title,
      description: t.description ?? '',
      status: t.status,
      priority: t.priority,
      category: t.category ?? '',
    });
  };

  const handleCreateBlank = async (e: FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const title = newTitle.trim();
    if (!title) {
      setLocalError('Title is required');
      return;
    }
    setBusyId('__new__');
    try {
      await createTemplate({
        title,
        description: newDescription.trim() || null,
        category: newCategory.trim() || null,
      });
      setNewTitle('');
      setNewDescription('');
      setNewCategory('');
    } catch (err) {
      setLocalError(getErrorMessage(err, 'Failed to create'));
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveEdit = async () => {
    if (!editId) return;
    setBusyId(editId);
    setLocalError(null);
    try {
      await updateTemplate(editId, {
        title: editForm.title.trim(),
        description: editForm.description.trim() || null,
        status: editForm.status,
        priority: editForm.priority,
        category: editForm.category.trim() || null,
      });
      setEditId(null);
    } catch (err) {
      setLocalError(getErrorMessage(err, 'Failed to update'));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="border rounded-lg bg-white shadow-sm p-6 space-y-6">
      <div className="flex flex-wrap items-end gap-4 justify-between">
        <div>
          <h2 className="text-xl font-semibold">Task templates</h2>
          <p className="text-sm text-gray-600 mt-1">
            Save reusable task shapes and spawn tasks (including bulk).
          </p>
        </div>
        <label className="flex flex-col text-sm gap-1">
          <span className="text-gray-600">Filter by category</span>
          <input
            className="border rounded px-3 py-2 min-w-[12rem]"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="e.g. Onboarding"
          />
        </label>
      </div>

      {(error || localError) && (
        <p className="text-sm text-red-600" role="alert">
          {error ?? localError}
        </p>
      )}

      <form
        onSubmit={handleCreateBlank}
        className="rounded-lg border border-dashed border-gray-200 p-4 space-y-3 bg-gray-50/50"
      >
        <h3 className="text-sm font-medium text-gray-800">New template</h3>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            required
            className="border rounded px-3 py-2"
            placeholder="Title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <input
            className="border rounded px-3 py-2"
            placeholder="Category (optional)"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
          />
        </div>
        <textarea
          className="w-full border rounded px-3 py-2"
          rows={2}
          placeholder="Description (optional)"
          value={newDescription}
          onChange={(e) => setNewDescription(e.target.value)}
        />
        <button
          type="submit"
          disabled={busyId === '__new__'}
          className="px-4 py-2 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-50"
        >
          {busyId === '__new__' ? 'Saving…' : 'Create template'}
        </button>
      </form>

      {loading && templates.length === 0 ? (
        <p className="text-sm text-gray-500">Loading templates…</p>
      ) : templates.length === 0 ? (
        <p className="text-sm text-gray-500">No templates yet.</p>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped)
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([group, items]) => (
              <section key={group}>
                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
                  {group}
                </h3>
                <ul className="space-y-4 list-none m-0 p-0">
                  {items.map((t) => (
                    <li
                      key={t.id}
                      className="border rounded-lg p-4 bg-white shadow-sm"
                    >
                      {editId === t.id ? (
                        <div className="space-y-3">
                          <input
                            className="w-full border rounded px-3 py-2"
                            value={editForm.title}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                title: e.target.value,
                              }))
                            }
                          />
                          <textarea
                            className="w-full border rounded px-3 py-2"
                            rows={2}
                            value={editForm.description}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                description: e.target.value,
                              }))
                            }
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              className="border rounded px-2 py-2"
                              value={editForm.status}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  status: e.target.value,
                                }))
                              }
                            >
                              <option value="TODO">TODO</option>
                              <option value="IN_PROGRESS">IN_PROGRESS</option>
                              <option value="DONE">DONE</option>
                            </select>
                            <select
                              className="border rounded px-2 py-2"
                              value={editForm.priority}
                              onChange={(e) =>
                                setEditForm((f) => ({
                                  ...f,
                                  priority: e.target.value,
                                }))
                              }
                            >
                              <option value="LOW">LOW</option>
                              <option value="MEDIUM">MEDIUM</option>
                              <option value="HIGH">HIGH</option>
                            </select>
                          </div>
                          <input
                            className="w-full border rounded px-3 py-2"
                            placeholder="Category"
                            value={editForm.category}
                            onChange={(e) =>
                              setEditForm((f) => ({
                                ...f,
                                category: e.target.value,
                              }))
                            }
                          />
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit()}
                              disabled={busyId === t.id}
                              className="px-3 py-1 bg-green-600 text-white rounded text-sm"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditId(null)}
                              className="px-3 py-1 border rounded text-sm"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex justify-between gap-4 items-start">
                            <div className="min-w-0">
                              <h4 className="font-semibold text-lg truncate">
                                {t.title}
                              </h4>
                              <p className="text-sm text-gray-600 mt-1 line-clamp-2">
                                {t.description ?? '—'}
                              </p>
                              <div className="flex flex-wrap gap-2 mt-2">
                                <span className="text-xs px-2 py-0.5 bg-blue-50 text-blue-800 rounded">
                                  {t.status}
                                </span>
                                <span className="text-xs px-2 py-0.5 bg-gray-100 rounded">
                                  {t.priority}
                                </span>
                                <span className="text-xs text-gray-500">
                                  by{' '}
                                  {t.user
                                    ? byAuthor(t.user)
                                    : t.userId.slice(0, 8)}
                                </span>
                              </div>
                            </div>
                            <div className="flex flex-col gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setExpandId((id) =>
                                    id === t.id ? null : t.id,
                                  );
                                  setBulkCount(1);
                                  setBulkAssignees([]);
                                }}
                                className="px-3 py-1 text-sm bg-indigo-600 text-white rounded hover:bg-indigo-700"
                              >
                                Create tasks
                              </button>
                              {currentUserId === t.userId && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => startEdit(t)}
                                    className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      if (
                                        !window.confirm(
                                          'Delete this template?',
                                        )
                                      )
                                        return;
                                      setBusyId(t.id);
                                      try {
                                        await deleteTemplate(t.id);
                                      } finally {
                                        setBusyId(null);
                                      }
                                    }}
                                    disabled={busyId === t.id}
                                    className="px-3 py-1 text-sm text-red-600 border border-red-200 rounded hover:bg-red-50"
                                  >
                                    Delete
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                          {expandId === t.id && (
                            <div className="mt-4 pt-4 border-t border-gray-100 space-y-3">
                              <label className="block text-sm">
                                <span className="text-gray-600">
                                  Number of tasks (1–50)
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={50}
                                  className="mt-1 border rounded px-2 py-1 w-24"
                                  value={bulkCount}
                                  onChange={(e) =>
                                    setBulkCount(
                                      Math.max(
                                        1,
                                        Math.min(
                                          50,
                                          Number(e.target.value) || 1,
                                        ),
                                      ),
                                    )
                                  }
                                />
                              </label>
                              <AssigneePicker
                                id={`tpl-assign-${t.id}`}
                                users={users}
                                value={bulkAssignees}
                                onChange={setBulkAssignees}
                              />
                              <button
                                type="button"
                                disabled={busyId === t.id}
                                onClick={async () => {
                                  setBusyId(t.id);
                                  setLocalError(null);
                                  try {
                                    await createTasksFromTemplate(t.id, {
                                      count: bulkCount,
                                      assigneeIds:
                                        bulkAssignees.length > 0
                                          ? bulkAssignees
                                          : undefined,
                                    });
                                    setExpandId(null);
                                    await onAfterCreateTasks();
                                  } catch (err) {
                                    setLocalError(
                                      getErrorMessage(err, 'Failed to create tasks'),
                                    );
                                  } finally {
                                    setBusyId(null);
                                  }
                                }}
                                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {busyId === t.id ? 'Creating…' : 'Create'}
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
        </div>
      )}
    </div>
  );
}
