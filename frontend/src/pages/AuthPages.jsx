import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, useLocation } from "react-router-dom";
import { clearAuthError, login, register } from "../features/auth/authSlice";

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="text-2xl font-bold text-indigo-600">TaskFlow</div>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">{title}</h1>
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">{children}</div>
      </div>
    </div>
  );
}

function useAuthForm(initial) {
  const dispatch = useDispatch();
  const { user, status, error } = useSelector((s) => s.auth);
  const [values, setValues] = useState(initial);
  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);
  const onChange = (e) => setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
  return { dispatch, user, loading: status === "loading", error, values, onChange };
}

export function LoginPage() {
  const { dispatch, user, loading, error, values, onChange } = useAuthForm({ email: "", password: "" });
  const from = useLocation().state?.from?.pathname ?? "/";
  if (user) return <Navigate to={from} replace />;

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to manage your tasks">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          dispatch(login(values));
        }}
      >
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email"
            value={values.email} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" required
            autoComplete="current-password" value={values.password} onChange={onChange} />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? "Logging in…" : "Log in"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        New here? <Link className="font-medium text-indigo-600 hover:underline" to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { dispatch, user, loading, error, values, onChange } = useAuthForm({
    full_name: "",
    email: "",
    password: "",
  });
  if (user) return <Navigate to="/" replace />;

  return (
    <AuthLayout title="Create your account" subtitle="Start organizing your work in minutes">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          dispatch(register(values));
        }}
      >
        <div>
          <label className="label" htmlFor="full_name">Full name</label>
          <input className="input" id="full_name" name="full_name" required maxLength={100}
            value={values.full_name} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input className="input" id="email" name="email" type="email" required autoComplete="email"
            value={values.email} onChange={onChange} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input className="input" id="password" name="password" type="password" required minLength={8}
            maxLength={72} autoComplete="new-password" value={values.password} onChange={onChange} />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="btn-primary w-full" disabled={loading}>{loading ? "Creating…" : "Create account"}</button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-500">
        Already have an account? <Link className="font-medium text-indigo-600 hover:underline" to="/login">Log in</Link>
      </p>
    </AuthLayout>
  );
}
