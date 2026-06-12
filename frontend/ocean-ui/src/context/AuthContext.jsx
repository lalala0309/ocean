import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    const storedToken = localStorage.getItem("token");

    if (storedUser) setUser(JSON.parse(storedUser));
    if (storedToken) setToken(storedToken);
  }, []);

  const login = (data) => {
    const userData = {
      authId: data.authId,
      fullName: data.fullName,
      email: data.email,
      role: data.role,
      roleName: data.roleName,
      roleDisplay: data.roleDisplay,
      avatarUrl: data.avatarUrl || "",
    };

    setUser(userData);
    setToken(data.token);

    localStorage.setItem("user", JSON.stringify(userData));
      localStorage.setItem("token", data.token);
      localStorage.setItem("role", data.role);
      localStorage.setItem("roleDisplay", data.roleDisplay);
  localStorage.setItem("userAvatar", data.avatarUrl || "");
      localStorage.setItem("authId", data.authId);
  localStorage.setItem("fullName", data.fullName);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
