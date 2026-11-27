import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import TaskCard from "../components/TaskCard";
import TaskFormModal from "../components/TaskFormModal";
import { logout } from "../features/auth/authSlice";
import {
  PAGE_SIZE,
  createTask,
  deleteTask,
  fetchStats,
  fetchTasks,
  setFilter,
  setPage,
  updateTask,
} from "../features/tasks/tasksSlice";

function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold ${accent ?? "text-slate-900"}`}>{value ?? "–"}</div>
    </div>
  );
}

export default function DashboardPage() {
  const dispatch = useDispatch();
  const user = useSelector((s) => s.auth.user);
  const { items, total, page, filters, stats, loading, error } = useSelector((s) => s.tasks);

  const [search, setSearch] = useState(filters.search);
  const debouncedSearch = useDebounced(search);
  const [editing, setEditing] = useState(null); // null = closed, {} = new task, task = edit

  useEffect(() => {
    if (debouncedSearch !== filters.search) dispatch(setFilter({ key: "search", value: debouncedSearch }));
  }, [debouncedSearch, filters.search, dispatch]);

  useEffect(() => {
    dispatch(fetchTasks());
  }, [dispatch, filters, page]);

  useEffect(() => {
    dispatch(fetchStats());
  }, [dispatch]);

  const onStatusChange = useCallback(
    (task, status) => dispatch(updateTask({ id: task.id, changes: { status } })),
    [dispatch]
  );
  const onDelete = useCallback(
    (task) => {
      if (window.confirm(`Delete "${task.title}"? This can't be undone.`)) dispatch(deleteTask(task.id));
    },
    [dispatch]
  );
  const onEdit = useCallback((task) => setEditing(task), []);
  const closeModal = useCallback(() => setEditing(null), []);

  const onSave = (data) =>
    editing?.id
      ? dispatch(updateTask({ id: editing.id, changes: data })).unwrap()
      : dispatch(createTask(data)).unwrap();

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = filters.status || filters.priority || filters.search;

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3">
          <span className="text-lg font-bold text-indigo-600">TaskFlow</span>
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-slate-600 sm:inline">{user?.full_name}</span>
            <button className="btn-ghost py-1.5" onClick={() => dispatch(logout())}>Log out</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="To do" value={stats?.todo} />
          <StatCard label="In progress" value={stats?.in_progress} accent="text-indigo-600" />
          <StatCard label="Done" value={stats?.done} accent="text-emerald-600" />
          <StatCard label="Overdue" value={stats?.overdue} accent={stats?.overdue ? "text-red-600" : undefined} />
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            className="input sm:flex-1"
            placeholder="Search tasks…"
            aria-label="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="flex gap-2">
            <select className="input" aria-label="Filter by status" value={filters.status}
              onChange={(e) => dispatch(setFilter({ key: "status", value: e.target.value }))}>
              <option value="">All statuses</option>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
            <select className="input" aria-label="Filter by priority" value={filters.priority}
              onChange={(e) => dispatch(setFilter({ key: "priority", value: e.target.value }))}>
              <option value="">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select className="input" aria-label="Sort tasks" value={filters.sort}
              onChange={(e) => dispatch(setFilter({ key: "sort", value: e.target.value }))}>
              <option value="-created_at">Newest</option>
              <option value="created_at">Oldest</option>
              <option value="due_date">Due date</option>
              <option value="title">Title</option>
            </select>
          </div>
          <button className="btn-primary whitespace-nowrap" onClick={() => setEditing({})}>+ New task</button>
        </div>

        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}

        {items.length === 0 && !loading ? (
          <div className="mt-10 rounded-xl border border-dashed border-slate-300 p-10 text-center">
            <p className="font-medium text-slate-700">{hasFilters ? "No tasks match your filters" : "No tasks yet"}</p>
            <p className="mt-1 text-sm text-slate-500">
              {hasFilters ? "Try a different search or filter." : "Create your first task to get started."}
            </p>
          </div>
        ) : (
          <ul className={`mt-4 space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {items.map((task) => (
              <TaskCard key={task.id} task={task} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange} />
            ))}
          </ul>
        )}

        {pages > 1 && (
          <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Pagination">
            <button className="btn-ghost" disabled={page <= 1} onClick={() => dispatch(setPage(page - 1))}>Previous</button>
            <span className="text-slate-600">Page {page} of {pages} · {total} tasks</span>
            <button className="btn-ghost" disabled={page >= pages} onClick={() => dispatch(setPage(page + 1))}>Next</button>
          </nav>
        )}
      </main>

      {editing && <TaskFormModal task={editing.id ? editing : null} onSave={onSave} onClose={closeModal} />}
    </div>
  );
}
