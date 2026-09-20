import apiClient, {
    authHeaders,
} from "./apiClient";

/**
 * Provider tập thể lấy danh sách nhân viên
 * kèm vị trí GPS hiện tại / vị trí cuối cùng.
 */
export const getProviderEmployeeLocations =
    async () => {

        const token =
            localStorage.getItem("token");

        if (!token) {
            throw new Error(
                "Người dùng chưa đăng nhập"
            );
        }

        const response = await apiClient.get(
            "/api/map/provider/employees/locations",
            {
                headers: authHeaders(token),
            }
        );

        return response.data;
    };