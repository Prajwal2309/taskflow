import { useEffect, useState } from "react";

const empty = { title: "", description: "", status: "todo", priority: "medium", due_date: "" };

export default function TaskFormModal({ task, onSave, onClose }) {
  const [values, setValues] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    setValues(task ? { ...empty, ...task, description: task.description ?? "", due_date: task.due_date ?? "" } : empty);
  }, [task]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({
        title: values.title.trim(),
        description: values.description.trim() || null,
        status: values.status,
        priority: values.priority,
        due_date: values.due_date || null,
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-20 grid place-items-center bg-slate-900/40 px-4" onMouseDown={onClose}>
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        onSubmit={onSubmit}
        onMouseDown={(e) => e.stopPropagation()}
        className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-xl"
      >
        <h2 id="task-form-title" className="text-lg font-semibold text-slate-900">
          {task ? "Edit task" : "New task"}
        </h2>
        <div>
          <label className="label" htmlFor="title">Title</label>
          <input className="input" id="title" name="title" required maxLength={200} autoFocus
            value={values.title} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea className="input min-h-24" id="description" name="description" maxLength={5000}
            value={values.description} onChange={onChange} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="label" htmlFor="status">Status</label>
            <select className="input" id="status" name="status" value={values.status} onChange={onChange}>
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="priority">Priority</label>
            <select className="input" id="priority" name="priority" value={values.priority} onChange={onChange}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="label" htmlFor="due_date">Due date</label>
            <input className="input" id="due_date" name="due_date" type="date"
              value={values.due_date} onChange={onChange} />
          </div>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary" disabled={saving}>{saving ? "Saving…" : task ? "Save changes" : "Create task"}</button>
        </div>
      </form>
    </div>
  );
}
