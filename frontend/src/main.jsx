import React from "react";
import ReactDOM from "react-dom/client";
import { Provider } from "react-redux";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { store } from "./app/store";
import { fetchMe, logout } from "./features/auth/authSlice";
import { tokenStorage } from "./api/client";
import "./index.css";

// Restore the session from a saved token, and log out if the API says it expired.
if (tokenStorage.get()) store.dispatch(fetchMe());
window.addEventListener("auth:expired", () => store.dispatch(logout()));

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
);
