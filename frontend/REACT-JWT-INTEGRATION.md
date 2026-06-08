# React Frontend JWT Integration Guide

## Overview

This guide covers how to implement JWT authentication in React frontend with Axios interceptors.

---

## Project Setup

### Install Dependencies

```bash
npm install axios
```

---

## 1. API Client Configuration

### `src/api/apiClient.js`

```javascript
import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8080";

/**
 * Axios instance with default configuration
 */
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

/**
 * Request interceptor to attach JWT token to all requests
 *
 * This runs before every request to automatically add:
 * Authorization: Bearer <token>
 */
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");

    // If token exists, add to Authorization header
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor to handle token expiration
 *
 * This runs after every response to:
 * - Handle 401 (token expired/invalid)
 * - Redirect to login
 * - Clear user data
 */
apiClient.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Handle 401 Unauthorized (token expired or invalid)
    if (error.response && error.response.status === 401) {
      // Clear local storage
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      localStorage.removeItem("tokenType");

      // Redirect to login
      window.location.href = "/login";

      return Promise.reject(new Error("Token expired. Please login again."));
    }

    // Handle 403 Forbidden (insufficient permissions)
    if (error.response && error.response.status === 403) {
      return Promise.reject(new Error("You do not have permission to access this resource."));
    }

    return Promise.reject(error);
  }
);

export default apiClient;
```

### `src/api/AuthApi.js`

```javascript
import apiClient from "./apiClient";

const AUTH_BASE = "/api/auth";

/**
 * Login API call
 *
 * @param {object} payload - { email, password, latitude, longitude }
 * @returns {Promise} AuthResponseDTO with token and user info
 */
export const login = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/login`, payload);
  return response.data;
};

/**
 * Register new account
 */
export const register = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/register`, payload);
  return response.data;
};

/**
 * Google OAuth login
 */
export const loginWithGoogle = async (payload) => {
  const response = await apiClient.post(`${AUTH_BASE}/google`, payload);
  return response.data;
};

export default apiClient;
```

---

## 2. Authentication Context/Hook

### `src/context/AuthContext.jsx`

```javascript
import React, { createContext, useContext, useState, useEffect } from "react";

/**
 * Authentication Context
 *
 * Provides authentication state and methods to the entire app
 */
const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  /**
   * Initialize auth state from localStorage on app load
   */
  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      setToken(storedToken);
      setUser(JSON.parse(storedUser));
    }

    setIsLoading(false);
  }, []);

  /**
   * Save login data to local state and localStorage
   */
  const saveAuth = (authResponse) => {
    const { accessToken, user } = authResponse;

    // Save to local state
    setToken(accessToken);
    setUser(user);

    // Save to localStorage
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(user));
    localStorage.setItem("tokenType", "Bearer");

    // Optional: store additional user info for quick access
    localStorage.setItem("authId", user.authId);
    localStorage.setItem("email", user.email);
    localStorage.setItem("role", user.role);
    localStorage.setItem("roleDisplay", user.roleDisplay);
  };

  /**
   * Clear auth data on logout
   */
  const logout = () => {
    setToken(null);
    setUser(null);

    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    localStorage.removeItem("tokenType");
    localStorage.removeItem("authId");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    localStorage.removeItem("roleDisplay");
  };

  /**
   * Check if user has specific role
   */
  const hasRole = (role) => {
    if (!user) return false;
    if (Array.isArray(role)) {
      return role.includes(user.role);
    }
    return user.role === role;
  };

  /**
   * Check if user is authenticated
   */
  const isAuthenticated = () => {
    return !!token && !!user;
  };

  const value = {
    user,
    token,
    isLoading,
    saveAuth,
    logout,
    hasRole,
    isAuthenticated,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Custom hook to use auth context
 *
 * Usage: const { user, token, logout } = useAuth();
 */
export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
```

---

## 3. Protected Routes

### `src/routes/ProtectedRoute.jsx`

```javascript
import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Protected Route Component
 *
 * Redirects to login if user is not authenticated
 * Optionally checks for specific roles
 */
export function ProtectedRoute({
  children,
  requiredRoles = null,
}) {
  const { isAuthenticated, hasRole, isLoading } = useAuth();

  // Show loading while checking authentication
  if (isLoading) {
    return <div>Loading...</div>;
  }

  // Not authenticated
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  // Check if user has required role
  if (requiredRoles && !hasRole(requiredRoles)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
}
```

### `src/routes/Routes.jsx`

```javascript
import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "../pages/auth/Login";
import Dashboard from "../pages/Dashboard";
import AdminPanel from "../pages/admin/AdminPanel";
import ProviderDashboard from "../pages/provider/ProviderDashboard";
import { ProtectedRoute } from "./ProtectedRoute";

export function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />

        {/* Protected routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />

        {/* Role-specific routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRoles={["ADMIN"]}>
              <AdminPanel />
            </ProtectedRoute>
          }
        />

        <Route
          path="/provider"
          element={
            <ProtectedRoute
              requiredRoles={[
                "SERVICE_PROVIDER_INDIVIDUAL",
                "SERVICE_PROVIDER_ORGANIZATION",
              ]}
            >
              <ProviderDashboard />
            </ProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}
```

---

## 4. Login Component

### `src/pages/auth/Login.jsx`

```javascript
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login } from "../../api/AuthApi";
import { useAuth } from "../../context/AuthContext";

export default function Login() {
  const navigate = useNavigate();
  const { saveAuth } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState(null);

  /**
   * Get user's current location
   */
  const getLocationAsync = () => {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        setErrorMsg("Browser does not support geolocation");
        resolve(null);
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
          };

          setUserLocation(location);
          setErrorMsg("");
          resolve(location);
        },
        (error) => {
          console.error("Location error:", error);
          setErrorMsg("Unable to get current location");
          resolve(null);
        }
      );
    });
  };

  /**
   * Handle login form submission
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setIsLoading(true);

    try {
      // Get location if not already retrieved
      const location = userLocation || (await getLocationAsync());

      if (!location) {
        setErrorMsg("Location is required for login");
        setIsLoading(false);
        return;
      }

      // Call login API
      const response = await login({
        email,
        password,
        latitude: location.latitude,
        longitude: location.longitude,
      });

      // Save authentication data
      saveAuth(response);

      // Redirect based on role
      redirectByRole(response.user.role);
    } catch (error) {
      console.error("Login error:", error);
      setErrorMsg(
        error.response?.data?.message ||
        error.message ||
        "Login failed. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Redirect based on user role
   */
  const redirectByRole = (role) => {
    switch (role) {
      case "ADMIN":
        navigate("/admin");
        break;
      case "SERVICE_PROVIDER_INDIVIDUAL":
      case "SERVICE_PROVIDER_ORGANIZATION":
        navigate("/provider");
        break;
      case "STAFF":
        navigate("/staff");
        break;
      default:
        navigate("/dashboard");
    }
  };

  return (
    <div className="login-container">
      <form onSubmit={handleSubmit} className="login-form">
        <h2>Login</h2>

        {errorMsg && <div className="error-message">{errorMsg}</div>}

        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={isLoading}
          />
        </div>

        <button type="submit" disabled={isLoading}>
          {isLoading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}
```

---

## 5. Using Auth in Components

### Getting Current User

```javascript
import React from "react";
import { useAuth } from "../context/AuthContext";

export function UserProfile() {
  const { user } = useAuth();

  if (!user) {
    return <div>No user information available</div>;
  }

  return (
    <div>
      <h2>{user.fullName}</h2>
      <p>Email: {user.email}</p>
      <p>Role: {user.roleDisplay}</p>
      {user.avatarUrl && <img src={user.avatarUrl} alt="Avatar" />}
    </div>
  );
}
```

### Checking User Role

```javascript
import React from "react";
import { useAuth } from "../context/AuthContext";

export function AdminPanel() {
  const { user, hasRole } = useAuth();

  if (!hasRole("ADMIN")) {
    return <div>You do not have permission to access this page</div>;
  }

  return (
    <div>
      <h1>Admin Panel</h1>
      <p>Welcome, {user.fullName}</p>
    </div>
  );
}
```

### Making Authenticated Requests

```javascript
import React, { useEffect, useState } from "react";
import apiClient from "../api/apiClient";

export function CustomerOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        // Token is automatically added by axios interceptor
        const response = await apiClient.get("/api/customer/orders");
        setOrders(response.data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;

  return (
    <ul>
      {orders.map((order) => (
        <li key={order.id}>{order.name}</li>
      ))}
    </ul>
  );
}
```

### Logout

```javascript
import React from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";

export function LogoutButton() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return <button onClick={handleLogout}>Logout</button>;
}
```

---

## 6. Environment Configuration

### `.env.development`

```
VITE_API_BASE_URL=http://localhost:8080
```

### `.env.production`

```
VITE_API_BASE_URL=https://api.yourdomain.com
```

### `vite.config.js`

```javascript
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
```

---

## 7. Complete App Setup

### `src/App.jsx`

```javascript
import React from "react";
import { AuthProvider } from "./context/AuthContext";
import { AppRoutes } from "./routes/Routes";
import "./App.css";

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
```

### `src/main.jsx`

```javascript
import React from "react"
import ReactDOM from "react-dom/client"
import App from "./App"
import "./index.css"

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)
```

---

## 8. Token Storage Strategies

### Option 1: localStorage (Current Approach)

**Pros:**
- Simple implementation
- Persists across tabs
- Easy to debug

**Cons:**
- Vulnerable to XSS attacks

**Use when:**
- SPAs with HttpOnly secure backend cookies not possible
- Need persistence across tabs

```javascript
localStorage.setItem("accessToken", token);
```

### Option 2: sessionStorage

**Pros:**
- Better security (cleared on tab close)
- XSS safe if HttpOnly not available

**Cons:**
- Lost on tab close
- Not shared across tabs

```javascript
sessionStorage.setItem("accessToken", token);
```

### Option 3: Memory + HttpOnly Secure Cookie (Best)

**Pros:**
- Most secure (HttpOnly cookies prevent JavaScript access)
- Automatic with every request
- Protected from XSS

**Cons:**
- Requires secure backend
- CORS considerations needed

```javascript
// Backend sets cookie (not in JavaScript)
// res.cookie('accessToken', token, {
//   httpOnly: true,
//   secure: true,  // HTTPS only
//   sameSite: 'Strict'
// });

// Frontend doesn't need to do anything
// axios automatically includes cookies
```

---

## 9. Common Issues & Solutions

### Issue: 403 Forbidden on Login

**Cause:**
- CORS configuration issue
- JWT filter blocking

**Solution:**
1. Check CORS is configured in API Gateway
2. Verify login endpoint is in permitAll()
3. Check that api-gateway forwards headers correctly

### Issue: Token Not Being Sent

**Cause:**
- Interceptor not setting Authorization header
- Token not in localStorage

**Solution:**
```javascript
// Debug interceptor
apiClient.interceptors.request.use((config) => {
  console.log("Request config:", config);
  return config;
});
```

### Issue: 401 After Login

**Cause:**
- Token expired
- JWT secret mismatch
- Clock skew

**Solution:**
1. Check token expiration time
2. Verify all services use same JWT_SECRET
3. Sync server clocks

### Issue: User Info Lost on Page Refresh

**Cause:**
- localStorage not properly retrieved

**Solution:**
```javascript
// AuthContext useEffect retrieves from localStorage
// Make sure to wait for isLoading to be false before rendering
if (isLoading) return <LoadingSpinner />;
```

---

## 10. Best Practices

1. **Always use HTTPS in production**
   - Prevents token interception

2. **Set secure token expiration**
   - Not too short (UX impact)
   - Not too long (security risk)
   - 24 hours is reasonable

3. **Implement token refresh**
   - Get new token before expiration
   - Or silently refresh on 401

4. **Clear data on logout**
   - Remove token
   - Remove user info
   - Clear all sensitive data

5. **Handle token expiration**
   - Redirect to login on 401
   - Show user-friendly message

6. **Test offline scenarios**
   - Network errors
   - Server timeout
   - Invalid token

7. **Monitor API usage**
   - Track authentication failures
   - Log suspicious patterns
   - Alert on anomalies
