export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");

    localStorage.removeItem("authId");
    localStorage.removeItem("fullName");
    localStorage.removeItem("email");
    localStorage.removeItem("role");
    localStorage.removeItem("roleDisplay");
    localStorage.removeItem("userAvatar");

    localStorage.removeItem("providerId");
    localStorage.removeItem("profileId");
};
