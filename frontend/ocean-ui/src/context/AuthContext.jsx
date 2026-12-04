import { useQueryClient } from "@tanstack/react-query";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

import { logout as logoutSession } from "../components/Logout";

// =====================================================
// AUTH CONTEXT
// =====================================================

// Context quản lý thông tin xác thực và vị trí người dùng.
const AuthContext = createContext();


// =====================================================
// LOCAL STORAGE UTILITIES
// =====================================================

/**
 * Đọc dữ liệu JSON từ localStorage.
 *
 * Tránh làm ứng dụng crash nếu dữ liệu lưu trữ
 * không tồn tại hoặc không đúng định dạng JSON.
 */
function readStoredJson(key) {
    try {
        const raw = localStorage.getItem(key);

        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}


// =====================================================
// AUTH PROVIDER
// =====================================================

export const AuthProvider = ({ children }) => {

    // Sử dụng QueryClient dùng chung được cung cấp tại main.jsx.
    const queryClient = useQueryClient();


    // =================================================
    // AUTH STATE
    // =================================================

    /*
     * Lazy initialization.
     *
     * Khôi phục thông tin đăng nhập ngay khi component
     * được khởi tạo, tránh render thêm một lần bằng useEffect.
     */
    const [user, setUser] = useState(
        () => readStoredJson("user")
    );

    const [token, setToken] = useState(
        () => localStorage.getItem("token")
    );

    const [location, setLocation] = useState(
        () => readStoredJson("userLocation")
    );


    // =================================================
    // QUERY CACHE MANAGEMENT
    // =================================================

    /**
     * FE01 - Client-side Caching.
     * FE05 - Cache Invalidation.
     * FE09 - Request Cancellation.
     *
     * Hủy query đang chạy và xóa cache của phiên cũ
     * khi người dùng thay đổi tài khoản hoặc token.
     */
    const resetQueryCache = useCallback(() => {

        void queryClient.cancelQueries();

        queryClient.clear();

    }, [queryClient]);


    // =================================================
    // RESET AUTH STATE
    // =================================================

    /**
     * Xóa trạng thái xác thực trong React Context.
     *
     * Khi user và token được cập nhật về null,
     * các hook phụ thuộc phiên đăng nhập sẽ cleanup.
     */
    const resetAuthState = useCallback(() => {

        setUser(null);
        setToken(null);
        setLocation(null);

    }, []);


    // =================================================
    // GLOBAL LOGOUT SYNCHRONIZATION
    // =================================================

    /**
     * Đồng bộ khi người dùng đăng xuất thông qua Logout.js.
     *
     * Áp dụng cho:
     * - Customer Topbar.
     * - Provider Sidebar.
     * - Staff Sidebar.
     * - Các component sử dụng logout() dùng chung.
     */
    useEffect(() => {

        const handleLogout = () => {
            resetAuthState();
        };

        window.addEventListener(
            "ocean-auth-logout",
            handleLogout
        );

        // Cleanup listener khi AuthProvider unmount.
        return () => {
            window.removeEventListener(
                "ocean-auth-logout",
                handleLogout
            );
        };

    }, [resetAuthState]);


    // =================================================
    // LOGIN
    // =================================================

    /**
     * Lưu thông tin xác thực sau khi đăng nhập thành công.
     *
     * Giữ nguyên:
     * - Chữ ký login(data, location).
     * - Cấu trúc user.
     * - Các key localStorage hiện tại.
     * - Cơ chế xử lý vị trí người dùng.
     */
    const login = useCallback((data, location) => {

        const previousToken =
            localStorage.getItem("token");

        const previousUser =
            readStoredJson("user");

        const accountChanged =
            String(previousUser?.authId ?? "") !==
            String(data.authId);


        /*
         * Không sử dụng cache của tài khoản hoặc
         * phiên đăng nhập trước đó.
         */
        if (
            accountChanged ||
            previousToken !== data.token
        ) {
            resetQueryCache();
        }


        // Xóa thông tin định danh phụ thuộc tài khoản cũ.
        if (accountChanged) {
            localStorage.removeItem("providerId");
            localStorage.removeItem("profileId");
        }


        // Chuẩn hóa thông tin người dùng.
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


        // =============================================
        // SAVE AUTH STORAGE
        // =============================================

        localStorage.setItem(
            "user",
            JSON.stringify(userData)
        );

        localStorage.setItem(
            "token",
            data.token
        );

        localStorage.setItem(
            "role",
            data.role
        );

        localStorage.setItem(
            "roleDisplay",
            data.roleDisplay
        );

        localStorage.setItem(
            "userAvatar",
            data.avatarUrl || ""
        );

        localStorage.setItem(
            "authId",
            data.authId
        );

        localStorage.setItem(
            "fullName",
            data.fullName
        );

        localStorage.setItem(
            "phone",
            data.phone || ""
        );

        localStorage.setItem(
            "email",
            data.email || ""
        );


        // =============================================
        // USER LOCATION
        // =============================================

        if (location) {

            setLocation(location);

            localStorage.setItem(
                "userLocation",
                JSON.stringify(location)
            );

        } else if (accountChanged) {

            // Không sử dụng vị trí của tài khoản trước.
            setLocation(null);

            localStorage.removeItem(
                "userLocation"
            );
        }


        // =============================================
        // UPDATE AUTH CONTEXT
        // =============================================

        setUser(userData);

        setToken(data.token);

    }, [resetQueryCache]);


    // =================================================
    // LOGOUT
    // =================================================

    /**
     * Sử dụng cơ chế đăng xuất tập trung tại Logout.js.
     *
     * Logout.js chịu trách nhiệm:
     * - Xóa thông tin xác thực trong localStorage.
     * - Hủy query đang chạy.
     * - Xóa TanStack Query Cache.
     * - Phát sự kiện ocean-auth-logout.
     *
     * Không lặp lại toàn bộ logic đăng xuất tại đây.
     */
    const logout = useCallback(() => {

        logoutSession();

    }, []);


    // =================================================
    // CONTEXT VALUE
    // =================================================

    /**
     * FE14 - Render Optimization.
     *
     * Giữ tham chiếu Context value khi các dependency
     * không thay đổi, hạn chế re-render không cần thiết.
     */
    const value = useMemo(
        () => ({
            user,
            token,
            location,
            login,
            logout,
        }),
        [
            user,
            token,
            location,
            login,
            logout,
        ]
    );


    // =================================================
    // PROVIDER
    // =================================================

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};


// =====================================================
// AUTH HOOK
// =====================================================

/**
 * Hook truy cập thông tin xác thực.
 *
 * Giữ nguyên cách sử dụng trong toàn bộ ứng dụng.
 */
export const useAuth = () => useContext(AuthContext);
