import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api } from "../../api/client";
import { logout } from "../auth/authSlice";

export const PAGE_SIZE = 8;

export const fetchTasks = createAsyncThunk("tasks/fetch", (_, { getState }) => {
  const { filters, page } = getState().tasks;
  return api("/tasks", { params: { ...filters, page, size: PAGE_SIZE } });
});

export const fetchStats = createAsyncThunk("tasks/stats", () => api("/tasks/stats"));

// After any change, reload the current page and the stats so counts stay correct.
const refresh = (dispatch) => Promise.all([dispatch(fetchTasks()), dispatch(fetchStats())]);

export const createTask = createAsyncThunk("tasks/create", async (data, { dispatch }) => {
  const task = await api("/tasks", { method: "POST", body: data });
  await refresh(dispatch);
  return task;
});

export const updateTask = createAsyncThunk("tasks/update", async ({ id, changes }, { dispatch }) => {
  const task = await api(`/tasks/${id}`, { method: "PATCH", body: changes });
  await refresh(dispatch);
  return task;
});

export const deleteTask = createAsyncThunk("tasks/delete", async (id, { dispatch }) => {
  await api(`/tasks/${id}`, { method: "DELETE" });
  await refresh(dispatch);
  return id;
});

const initialState = {
  items: [],
  total: 0,
  page: 1,
  filters: { status: "", priority: "", search: "", sort: "-created_at" },
  stats: null,
  loading: false,
  error: null,
};

const tasksSlice = createSlice({
  name: "tasks",
  initialState,
  reducers: {
    setFilter(state, { payload: { key, value } }) {
      state.filters[key] = value;
      state.page = 1;
    },
    setPage(state, { payload }) {
      state.page = payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTasks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchTasks.fulfilled, (state, { payload }) => {
        state.loading = false;
        state.items = payload.items;
        state.total = payload.total;
        // If the last item on a page was deleted, step back a page.
        const lastPage = Math.max(1, Math.ceil(payload.total / PAGE_SIZE));
        if (state.page > lastPage) state.page = lastPage;
      })
      .addCase(fetchTasks.rejected, (state, { error }) => {
        state.loading = false;
        state.error = error.message;
      })
      .addCase(fetchStats.fulfilled, (state, { payload }) => {
        state.stats = payload;
      })
      .addCase(logout, () => initialState);
  },
});

export const { setFilter, setPage } = tasksSlice.actions;
export default tasksSlice.reducer;
