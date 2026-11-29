
import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";

import Footer from "../components/layouts/public/Footer";
import Topbar from "../components/layouts/user/Topbar";

import "../styles/user-dark.css";

// Đọc lựa chọn đã lưu
const getSavedTheme = () => {
    try {
        return localStorage.getItem("ocean-display-mode") === "dark"
            ? "dark"
            : "light";
    } catch {
        return "light";
    }
};

export default function UserLayout() {
    const location = useLocation();

    const hideFooter = location.pathname === "/user/chat";

    const [theme, setTheme] = useState(getSavedTheme);

    useEffect(() => {
        // Nhận sự kiện khi chọn Sáng/Tối trong UserProfile
        const handleThemeChange = (event) => {
            const nextTheme =
                event.detail === "dark" ? "dark" : "light";

            setTheme(nextTheme);
        };

        // Đồng bộ khi đổi chế độ ở tab trình duyệt khác
        const handleStorageChange = (event) => {
            if (
                event.key === "ocean-display-mode" ||
                event.key === null
            ) {
                setTheme(getSavedTheme());
            }
        };

        window.addEventListener(
            "ocean-user-theme-change",
            handleThemeChange
        );

        window.addEventListener(
            "storage",
            handleStorageChange
        );

        return () => {
            window.removeEventListener(
                "ocean-user-theme-change",
                handleThemeChange
            );

            window.removeEventListener(
                "storage",
                handleStorageChange
            );
        };
    }, []);

    return (
        <div
            className="ocean-user relative min-h-screen overflow-x-clip"
            data-user-theme={theme}
        >
            <Topbar />

            <main>
                <Outlet />
            </main>

            {/* Các widget chat hiện đang tắt trong layout gốc */}

            {!hideFooter && <Footer />}
        </div>
    );
}
