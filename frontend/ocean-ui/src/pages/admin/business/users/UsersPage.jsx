import { formatApiDate } from "../../../../utils/dateTime";
import {
    useCallback,
    useEffect,
    useRef,
    useState,
} from "react";

import {
    getAdminUsersPage,
} from "../../../../api/UserApi";

import CustomerDetail from "../../../../components/admin/business/users/CustomerDetail";
import UserFilterBar from "../../../../components/admin/business/users/UserFilterBar";
import UserPageHeader from "../../../../components/admin/business/users/UserPageHeader";
import UserTable from "../../../../components/admin/business/users/UserTable";

const STATUS_ALL = "Tất cả";

const PAGE_SIZE = 10;

const USER_ROLES = ["CUSTOMER"];

const STATUS_API = {
    "Đang hoạt động": "ACTIVE",
    "Tạm khóa": "SUSPENDED",
    "Khóa vĩnh viễn": "BANNED",
};

// Tìm theo mã "KH05" -> authId 5
const parseCustomerCode = (value) => {
    const match = /^kh0*(\d+)$/i.exec(value);

    return match ? [Number(match[1])] : [];
};

const toCustomerRow = (user) => ({
    authId: user.authId,
    id: `KH${String(user.authId).padStart(2, "0")}`,
    name: user.fullName || "Chưa cập nhật",
    phone: user.phone || "Chưa cập nhật",
    email: user.email || "Chưa cập nhật",
    avatarUrl: user.avatarUrl || "",
    status: convertStatus(user.status),
    joinDate: user.createdAt
        ? formatApiDate(user.createdAt)
        : "Chưa cập nhật",
    completedOrders: 0,
    totalSpent: "0đ",
    address: "Chưa cập nhật",
});

const convertStatus = (
    status
) => {
    if (status === "ACTIVE") {
        return "Đang hoạt động";
    }

    if (status === "SUSPENDED") {
        return "Tạm khóa";
    }

    if (status === "BANNED") {
        return "Khóa vĩnh viễn";
    }

    return "Đang hoạt động";
};

const UsersPage = () => {
    const [
        users,
        setUsers,
    ] = useState([]);

    const [
        loading,
        setLoading,
    ] = useState(true);

    const [
        error,
        setError,
    ] = useState("");

    const [
        keyword,
        setKeyword,
    ] = useState("");

    const [
        selectedStatus,
        setSelectedStatus,
    ] = useState(
        STATUS_ALL
    );

    const [page, setPage] = useState(0);

    const [
        selectedCustomer,
        setSelectedCustomer,
    ] = useState(null);

    const [totalElements, setTotalElements] = useState(0);
    const [counts, setCounts] = useState([]);
    const [reload, setReload] = useState(0);
    const requestSeq = useRef(0);

    const loadUsers = useCallback(() => {
        setReload((value) => value + 1);
    }, []);

    // Phân trang ở server: mỗi lần chỉ tải 1 trang
    useEffect(() => {
        const seq = ++requestSeq.current;

        setLoading(true);
        setError("");

        // Chờ 300ms để không gọi API theo từng phím gõ
        const timer = setTimeout(async () => {
            try {
                const search = keyword.trim();

                const data = await getAdminUsersPage({
                    roles: USER_ROLES,
                    status: STATUS_API[selectedStatus],
                    keyword: search,
                    extraIds: parseCustomerCode(search),
                    page,
                    size: PAGE_SIZE,
                });

                if (seq !== requestSeq.current) {
                    return;
                }

                setUsers((data?.content ?? []).map(toCustomerRow));
                setTotalElements(data?.totalElements ?? 0);
                setCounts(data?.counts ?? []);
                setLoading(false);
            } catch (err) {
                if (seq !== requestSeq.current) {
                    return;
                }

                console.error("Lỗi lấy danh sách người dùng:", err);
                setUsers([]);
                setTotalElements(0);
                setError(err?.message || "Đã xảy ra lỗi khi tải dữ liệu.");
                setLoading(false);
            }
        }, 300);

        return () => clearTimeout(timer);
    }, [keyword, selectedStatus, page, reload]);

    // Số đếm tính trên toàn bộ khách hàng
    const countByStatus = (status) =>
        counts
            .filter(
                (item) =>
                    status === STATUS_ALL ||
                    convertStatus(item.status) === status
            )
            .reduce((sum, item) => sum + Number(item.total), 0);

    const statusOptions = [
        STATUS_ALL,
        "Đang hoạt động",
        "Tạm khóa",
        "Khóa vĩnh viễn",
    ].map((status) => ({
        value: status,
        label: status,
        count: countByStatus(status),
    }));

    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

    const handleKeywordChange = (value) => {
        setKeyword(value);
        setPage(0);
    };

    const handleStatusChange = (value) => {
        setSelectedStatus(value);
        setPage(0);
    };

    const handleReset = () => {
        setKeyword("");
        setSelectedStatus(STATUS_ALL);
        setPage(0);
    };

    if (selectedCustomer) {
        return (
            <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
                <div className="mx-auto max-w-[1600px]">
                    <CustomerDetail
                        customer={
                            selectedCustomer
                        }
                        onBack={() =>
                            setSelectedCustomer(
                                null
                            )
                        }
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-full w-full px-3 text-slate-900 md:px-4 xl:px-5">
            <div className="mx-auto max-w-[1600px] space-y-2">

                <UserPageHeader
                    totalUsers={
                        countByStatus(STATUS_ALL)
                    }
                    activeUsers={
                        countByStatus("Đang hoạt động")
                    }
                    loading={
                        loading
                    }
                    onRefresh={
                        loadUsers
                    }
                />

                <UserFilterBar
                    keyword={
                        keyword
                    }
                    selectedStatus={
                        selectedStatus
                    }
                    statusOptions={
                        statusOptions
                    }
                    resultCount={
                        totalElements
                    }
                    onKeywordChange={
                        handleKeywordChange
                    }
                    onStatusChange={
                        handleStatusChange
                    }
                    onReset={
                        handleReset
                    }
                />

                <UserTable
                    users={users}
                    loading={loading}
                    error={error}
                    page={page}
                    totalPages={totalPages}
                    totalElements={totalElements}
                    onPageChange={setPage}
                    onRetry={loadUsers}
                    onView={setSelectedCustomer}
                />
            </div>
        </div>
    );
};

export default UsersPage;