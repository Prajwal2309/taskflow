import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { api, tokenStorage } from "../../api/client";

export const login = createAsyncThunk("auth/login", async ({ email, password }, { dispatch }) => {
  const { access_token } = await api("/auth/login", { method: "POST", form: { username: email, password } });
  tokenStorage.set(access_token);
  return dispatch(fetchMe()).unwrap();
});

export const register = createAsyncThunk("auth/register", async (data, { dispatch }) => {
  await api("/auth/register", { method: "POST", body: data });
  return dispatch(login({ email: data.email, password: data.password })).unwrap();
});

export const fetchMe = createAsyncThunk("auth/me", () => api("/auth/me"));

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    // "idle" until we've checked a stored token, so protected pages don't flash the login screen.
    status: tokenStorage.get() ? "checking" : "idle",
    error: null,
  },
  reducers: {
    logout(state) {
      tokenStorage.clear();
      state.user = null;
      state.status = "idle";
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMe.fulfilled, (state, { payload }) => {
        state.user = payload;
        state.status = "idle";
      })
      .addCase(fetchMe.rejected, (state) => {
        tokenStorage.clear();
        state.user = null;
        state.status = "idle";
      });

    for (const thunk of [login, register]) {
      builder
        .addCase(thunk.pending, (state) => {
          state.status = "loading";
          state.error = null;
        })
        .addCase(thunk.fulfilled, (state) => {
          state.status = "idle";
        })
        .addCase(thunk.rejected, (state, { error }) => {
          state.status = "idle";
          state.error = error.message;
        });
    }
  },
});

export const { logout, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
