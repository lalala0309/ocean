import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App.jsx";

import { AuthProvider } from "./context/AuthContext";
import { CallProvider } from "./context/CallContext";

import "./index.css";
import "leaflet/dist/leaflet.css";

createRoot(
  document.getElementById("root")
).render(
  <StrictMode>
    <AuthProvider>
      <CallProvider>
        <App />
      </CallProvider>
    </AuthProvider>
  </StrictMode>
);