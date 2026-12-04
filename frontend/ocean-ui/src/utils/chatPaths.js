export function getChatPathByRole(
    role = localStorage.getItem("role")
) {
    if (role === "STAFF") {
        return "/staff/messages";
    }

    if (role === "SERVICE_PROVIDER_INDIVIDUAL") {
        return "/provider/messages-individual";
    }

    if (role === "SERVICE_PROVIDER_ORGANIZATION") {
        return "/provider/messages";
    }

    return "/user/chat";
}

export function isChatPath(pathname) {
    const path = String(pathname || "").replace(/\/+$/, "");

    return [
        "/user/chat",
        "/staff/messages",
        "/provider/messages",
        "/provider/messages-individual",
    ].includes(path);
}
