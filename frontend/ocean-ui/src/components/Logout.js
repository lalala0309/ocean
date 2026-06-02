export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("authId");
    localStorage.removeItem("fullName");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
};