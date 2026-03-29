import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ActivityFeed } from '../components/ActivityFeed';
import { TaskList } from '../components/TaskList';
import { TaskForm } from '../components/TaskForm';
import { TemplateLibrary } from '../components/TemplateLibrary';
import { useTasks } from '../hooks/useTasks';
import { useAuth } from '../hooks/useAuth';
import { useUsers } from '../hooks/useUsers';
import { useTemplates } from '../hooks/useTemplates';
import type { TaskCreateBody } from '../types';

type DashboardView = 'tasks' | 'templates' | 'audit';

function parseView(raw: string | null): DashboardView {
  if (raw === 'templates' || raw === 'audit') return raw;
  return 'tasks';
}

const VIEW_TABS: { id: DashboardView; label: string }[] = [
  { id: 'tasks', label: 'Tasks' },
  { id: 'templates', label: 'Templates' },
  { id: 'audit', label: 'Audit log' },
];

export const Dashboard = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseView(searchParams.get('view'));

  const setView = (v: DashboardView) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (v === 'tasks') {
          next.delete('view');
        } else {
          next.set('view', v);
        }
        return next;
      },
      { replace: true },
    );
  };

  const [showForm, setShowForm] = useState(false);
  const [filters] = useState<Record<string, string>>({});
  const [activityTick, setActivityTick] = useState(0);
  const bumpActivity = () => setActivityTick((n) => n + 1);

  useEffect(() => {
    if (view !== 'tasks') {
      setShowForm(false);
    }
  }, [view]);

  const {
    tasks,
    loading,
    createTask,
    updateTask,
    deleteTask,
    refetch: refetchTasks,
  } = useTasks(filters);
  const { logout, user } = useAuth();
  const { users, loading: usersLoading, error: usersError } = useUsers();
  const templates = useTemplates();
  const navigate = useNavigate();

  const handleCreateTask = async (taskData: TaskCreateBody) => {
    await createTask(taskData);
    setShowForm(false);
    bumpActivity();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleSaveAsTemplate = async (body: {
    title: string;
    description?: string | null;
    status: string;
    priority: string;
    category?: string | null;
  }) => {
    await templates.createTemplate(body);
    bumpActivity();
  };

  const handleAfterTemplateTasks = async () => {
    await refetchTasks();
    bumpActivity();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold">Dashboard</h1>
            {user && (
              <p className="text-sm text-gray-600 mt-1">
                Welcome, {user.name || user.username}!
              </p>
            )}
          </div>
          <div className="flex gap-2">
            {view === 'tasks' && (
              <button
                type="button"
                onClick={() => setShowForm(!showForm)}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600"
              >
                {showForm ? 'Cancel' : 'New Task'}
              </button>
            )}
            <button
              type="button"
              onClick={handleLogout}
              className="bg-red-500 text-white px-4 py-2 rounded hover:bg-red-600"
            >
              Logout
            </button>
          </div>
        </div>

        <div
          className="inline-flex rounded-lg border border-gray-200 bg-white p-1 shadow-sm"
          role="tablist"
          aria-label="Dashboard sections"
        >
          {VIEW_TABS.map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(tab.id)}
                className={`rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-slate-800 text-white shadow'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {usersError && (
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
            {usersError} — assignee picker may be empty until this resolves.
          </p>
        )}

        {view === 'tasks' && showForm && user && (
          <div className="bg-white rounded-lg shadow-md p-6">
            {usersLoading ? (
              <p className="text-sm text-gray-500">Loading directory…</p>
            ) : (
              <TaskForm
                onSubmit={handleCreateTask}
                users={users}
                currentUserId={user.id}
              />
            )}
          </div>
        )}

        {view === 'tasks' && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">Tasks</h2>
            <TaskList
              tasks={tasks}
              loading={loading}
              updateTask={updateTask}
              deleteTask={deleteTask}
              users={users}
              currentUserId={user?.id}
              onSaveAsTemplate={handleSaveAsTemplate}
              onActivityRefresh={bumpActivity}
            />
          </div>
        )}

        {view === 'templates' && (
          <TemplateLibrary
            templates={templates.templates}
            loading={templates.loading}
            error={templates.error}
            category={templates.category}
            setCategory={templates.setCategory}
            currentUserId={user?.id}
            users={users}
            createTemplate={templates.createTemplate}
            updateTemplate={templates.updateTemplate}
            deleteTemplate={templates.deleteTemplate}
            createTasksFromTemplate={templates.createTasksFromTemplate}
            onAfterCreateTasks={handleAfterTemplateTasks}
          />
        )}

        {view === 'audit' && (
          <ActivityFeed
            users={users}
            refreshToken={activityTick}
            layout="page"
          />
        )}
      </div>
    </div>
  );
};
