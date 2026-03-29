import { useState } from 'react';
import type { PublicUser, Task, TaskUpdateBody } from '../types';
import { CommentSection } from './CommentSection';
import { AssigneePicker } from './AssigneePicker';
import { getErrorMessage } from '../utils/errorMessage';

type EditFormState = {
  title: string;
  description: string;
  status: string;
  priority: string;
  assigneeIds: string[];
};

type TaskListProps = {
  tasks: Task[];
  loading: boolean;
  updateTask: (id: string, taskData: TaskUpdateBody) => Promise<Task>;
  deleteTask: (id: string) => Promise<void>;
  users: PublicUser[];
  currentUserId?: string;
  onSaveAsTemplate?: (body: {
    title: string;
    description?: string | null;
    status: string;
    priority: string;
    category?: string | null;
  }) => Promise<void>;
  onActivityRefresh?: () => void;
};

const emptyEdit: EditFormState = {
  title: '',
  description: '',
  status: 'TODO',
  priority: 'MEDIUM',
  assigneeIds: [],
};

const assigneeLabel = (u: PublicUser) => u.name?.trim() || u.username;

export const TaskList = ({
  tasks,
  loading,
  deleteTask,
  updateTask,
  users,
  currentUserId,
  onSaveAsTemplate,
  onActivityRefresh,
}: TaskListProps) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<EditFormState>(emptyEdit);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveTplBusy, setSaveTplBusy] = useState<string | null>(null);

  const handleEditClick = (task: Task) => {
    setEditingId(task.id);
    setSaveError(null);
    setEditFormData({
      title: task.title,
      description: task.description ?? '',
      status: task.status,
      priority: task.priority,
      assigneeIds: task.assignments?.map((a) => a.userId) ?? [],
    });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditFormData(emptyEdit);
    setSaveError(null);
  };

  const handleSaveEdit = async (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    setSaveError(null);
    try {
      const payload: TaskUpdateBody = {
        title: editFormData.title,
        description: editFormData.description,
        status: editFormData.status,
        priority: editFormData.priority,
      };
      if (currentUserId && task.userId === currentUserId) {
        payload.assigneeIds = editFormData.assigneeIds;
      }
      await updateTask(taskId, payload);
      setEditingId(null);
      setEditFormData(emptyEdit);
      onActivityRefresh?.();
    } catch (error) {
      setSaveError(getErrorMessage(error, 'Failed to update task'));
    }
  };

  const handleInputChange = (field: keyof EditFormState, value: string) => {
    setEditFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  if (loading) {
    return <div className="p-4">Loading tasks...</div>;
  }

  return (
    <div className="space-y-4">
      {tasks.map((task) => (
        <div
          key={task.id}
          className="border rounded-lg p-4 hover:shadow-md transition-shadow"
        >
          {editingId === task.id ? (
            <div className="space-y-4">
              {saveError && (
                <p className="text-sm text-red-600" role="alert">
                  {saveError}
                </p>
              )}
              <div>
                <label className="block text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  value={editFormData.title}
                  onChange={(e) => handleInputChange('title', e.target.value)}
                  className="w-full border rounded px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">
                  Description
                </label>
                <textarea
                  value={editFormData.description}
                  onChange={(e) =>
                    handleInputChange('description', e.target.value)
                  }
                  className="w-full border rounded px-3 py-2"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Status
                  </label>
                  <select
                    value={editFormData.status}
                    onChange={(e) =>
                      handleInputChange('status', e.target.value)
                    }
                    className="w-full border rounded px-3 py-2"
                  >
                    <option value="TODO">TODO</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="DONE">DONE</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Priority
                  </label>
                  <select
                    value={editFormData.priority}
                    onChange={(e) =>
                      handleInputChange('priority', e.target.value)
                    }
                    className="w-full border rounded px-3 py-2"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                  </select>
                </div>
              </div>
              {currentUserId === task.userId && (
                <AssigneePicker
                  id={`edit-assignees-${task.id}`}
                  users={users}
                  value={editFormData.assigneeIds}
                  onChange={(assigneeIds) =>
                    setEditFormData((prev) => ({ ...prev, assigneeIds }))
                  }
                />
              )}
              <div className="flex gap-2 justify-end">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleSaveEdit(task.id)}
                  className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-lg">{task.title}</h3>
                <p className="text-gray-600 mt-1">{task.description ?? ''}</p>
                <div className="flex flex-wrap gap-2 mt-2">
                  <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
                    {task.status}
                  </span>
                  <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-sm">
                    {task.priority}
                  </span>
                </div>
                {task.assignments && task.assignments.length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                      Assignees
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {task.assignments.map((a) => (
                        <span
                          key={a.id}
                          className="px-2 py-0.5 bg-emerald-50 text-emerald-900 rounded text-xs border border-emerald-100"
                        >
                          {assigneeLabel(a.user)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 shrink-0 justify-end">
                {currentUserId === task.userId && onSaveAsTemplate && (
                  <button
                    type="button"
                    disabled={saveTplBusy === task.id}
                    onClick={async () => {
                      const category =
                        window.prompt('Template category (optional)')?.trim() ??
                        '';
                      setSaveTplBusy(task.id);
                      try {
                        await onSaveAsTemplate({
                          title: task.title,
                          description: task.description,
                          status: task.status,
                          priority: task.priority,
                          category: category || null,
                        });
                        onActivityRefresh?.();
                      } finally {
                        setSaveTplBusy(null);
                      }
                    }}
                    className="px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 disabled:opacity-50 text-sm"
                  >
                    {saveTplBusy === task.id ? '…' : 'Save as template'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleEditClick(task)}
                  className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteTask(task.id);
                    onActivityRefresh?.();
                  }}
                  className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600"
                >
                  Delete
                </button>
              </div>
            </div>
          )}
          {currentUserId && (
            <CommentSection
              taskId={task.id}
              taskOwnerId={task.userId}
              currentUserId={currentUserId}
              onCommentsChanged={onActivityRefresh}
            />
          )}
        </div>
      ))}
    </div>
  );
};
