import { memo } from "react";

const PRIORITY_STYLES = {
  high: "bg-red-50 text-red-700 ring-red-200",
  medium: "bg-amber-50 text-amber-700 ring-amber-200",
  low: "bg-slate-100 text-slate-600 ring-slate-200",
};

const STATUS_LABELS = { todo: "To do", in_progress: "In progress", done: "Done" };
const NEXT_STATUS = { todo: "in_progress", in_progress: "done", done: "todo" };

function isOverdue(task) {
  if (!task.due_date || task.status === "done") return false;
  return task.due_date < new Date().toISOString().slice(0, 10);
}

function TaskCard({ task, onEdit, onDelete, onStatusChange }) {
  const overdue = isOverdue(task);
  const done = task.status === "done";

  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <button
        onClick={() => onStatusChange(task, NEXT_STATUS[task.status])}
        title={`Mark as ${STATUS_LABELS[NEXT_STATUS[task.status]]}`}
        aria-label={`Change status of ${task.title}, currently ${STATUS_LABELS[task.status]}`}
        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 text-[10px] text-white ${
          done ? "border-emerald-500 bg-emerald-500" : task.status === "in_progress" ? "border-indigo-500" : "border-slate-300"
        }`}
      >
        {done ? "✓" : task.status === "in_progress" ? <span className="h-2 w-2 rounded-full bg-indigo-500" /> : null}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className={`font-medium ${done ? "text-slate-400 line-through" : "text-slate-900"}`}>{task.title}</h3>
          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${PRIORITY_STYLES[task.priority]}`}>
            {task.priority}
          </span>
          <span className="text-xs text-slate-500">{STATUS_LABELS[task.status]}</span>
        </div>
        {task.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{task.description}</p>}
        {task.due_date && (
          <p className={`mt-2 text-xs ${overdue ? "font-medium text-red-600" : "text-slate-500"}`}>
            {overdue ? "Overdue · " : "Due "}
            {new Date(task.due_date + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
          </p>
        )}
      </div>

      <div className="flex shrink-0 gap-1">
        <button className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100" onClick={() => onEdit(task)}>
          Edit
        </button>
        <button className="rounded-md px-2 py-1 text-sm text-red-600 hover:bg-red-50" onClick={() => onDelete(task)}>
          Delete
        </button>
      </div>
    </li>
  );
}

export default memo(TaskCard);
