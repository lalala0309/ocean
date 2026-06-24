import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
 const [user, setUser] = useState(null);
const [token, setToken] = useState(null);
const [location, setLocation] = useState(null);

useEffect(() => {
  const storedUser = localStorage.getItem("user");
  const storedToken = localStorage.getItem("token");
  const storedLocation = localStorage.getItem("userLocation");

  if (storedUser) setUser(JSON.parse(storedUser));
  if (storedToken) setToken(storedToken);
  if (storedLocation) setLocation(JSON.parse(storedLocation));
}, []);

  const login = (data, location) => {
    const userData = {
      authId: data.authId,
      fullName: data.fullName,
      email: data.email,
      phone: data.phone || "",
      role: data.role,
      roleName: data.roleName,
      roleDisplay: data.roleDisplay,
      avatarUrl: data.avatarUrl || "",
    };

    setUser(userData);
    setToken(data.token);

    if (location) {
      setLocation(location);
      localStorage.setItem("userLocation", JSON.stringify(location));
    }

    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", data.token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("roleDisplay", data.roleDisplay);
    localStorage.setItem("userAvatar", data.avatarUrl || "");
    localStorage.setItem("authId", data.authId);
    localStorage.setItem("fullName", data.fullName);
    localStorage.setItem("phone", data.phone || "");
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.clear();
  };

  return (
    <AuthContext.Provider value={{ user, token, location, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
