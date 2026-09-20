import {
    useCallback,
    useEffect,
    useMemo,
    useState,
} from "react";

import {
    getUsers,
} from "../../../../api/ProviderApi";

import CustomerDetail from "../../../../components/admin/business/users/CustomerDetail";
import UserFilterBar from "../../../../components/admin/business/users/UserFilterBar";
import UserPageHeader from "../../../../components/admin/business/users/UserPageHeader";
import UserTable from "../../../../components/admin/business/users/UserTable";

const STATUS_ALL = "Tất cả";

const PAGE_SIZE = 10;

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

    const [
        currentPage,
        setCurrentPage,
    ] = useState(1);

    const [
        selectedCustomer,
        setSelectedCustomer,
    ] = useState(null);

    const loadUsers =
        useCallback(async () => {
            try {
                setLoading(true);
                setError("");

                const data =
                    await getUsers();

                const customerUsers =
                    Array.isArray(data)
                        ? data
                            .filter(
                                (
                                    user
                                ) =>
                                    user.role ===
                                    "CUSTOMER"
                            )
                            .map(
                                (
                                    user
                                ) => ({
                                    authId:
                                        user.authId,

                                    id: `KH${String(
                                        user.authId
                                    ).padStart(
                                        2,
                                        "0"
                                    )}`,

                                    name:
                                        user.fullName ||
                                        "Chưa cập nhật",

                                    phone:
                                        user.phone ||
                                        "Chưa cập nhật",

                                    email:
                                        user.email ||
                                        "Chưa cập nhật",

                                    avatarUrl:
                                        user.avatarUrl ||
                                        "",

                                    status:
                                        convertStatus(
                                            user.status
                                        ),

                                    joinDate:
                                        user.createdAt
                                            ? new Date(
                                                user.createdAt
                                            ).toLocaleDateString(
                                                "vi-VN"
                                            )
                                            : "Chưa cập nhật",

                                    completedOrders:
                                        0,

                                    totalSpent:
                                        "0đ",

                                    address:
                                        "Chưa cập nhật",
                                })
                            )
                        : [];

                setUsers(
                    customerUsers
                );
            } catch (err) {
                console.error(
                    "Lỗi lấy danh sách người dùng:",
                    err
                );

                setError(
                    err?.message ||
                    "Đã xảy ra lỗi khi tải dữ liệu."
                );
            } finally {
                setLoading(false);
            }
        }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    const statusOptions =
        useMemo(() => {
            const statuses = [
                STATUS_ALL,
                "Đang hoạt động",
                "Tạm khóa",
                "Khóa vĩnh viễn",
            ];

            return statuses.map(
                (status) => ({
                    value: status,

                    label: status,

                    count:
                        status ===
                            STATUS_ALL
                            ? users.length
                            : users.filter(
                                (
                                    user
                                ) =>
                                    user.status ===
                                    status
                            )
                                .length,
                })
            );
        }, [users]);

    const filteredUsers =
        useMemo(() => {
            const search =
                keyword
                    .trim()
                    .toLowerCase();

            return users.filter(
                (user) => {
                    const statusMatch =
                        selectedStatus ===
                        STATUS_ALL ||
                        user.status ===
                        selectedStatus;

                    if (!statusMatch) {
                        return false;
                    }

                    if (!search) {
                        return true;
                    }

                    const searchableText =
                        [
                            user.id,
                            user.name,
                            user.email,
                            user.phone,
                        ]
                            .join(" ")
                            .toLowerCase();

                    return searchableText.includes(
                        search
                    );
                }
            );
        }, [
            users,
            keyword,
            selectedStatus,
        ]);

    const totalPages =
        Math.max(
            1,
            Math.ceil(
                filteredUsers.length /
                PAGE_SIZE
            )
        );

    useEffect(() => {
        if (
            currentPage >
            totalPages
        ) {
            setCurrentPage(
                totalPages
            );
        }
    }, [
        currentPage,
        totalPages,
    ]);

    const paginatedUsers =
        useMemo(() => {
            const start =
                (currentPage - 1) *
                PAGE_SIZE;

            return filteredUsers.slice(
                start,
                start + PAGE_SIZE
            );
        }, [
            filteredUsers,
            currentPage,
        ]);

    const activeUsers =
        useMemo(
            () =>
                users.filter(
                    (user) =>
                        user.status ===
                        "Đang hoạt động"
                ).length,
            [users]
        );

    const handleKeywordChange = (
        value
    ) => {
        setKeyword(value);
        setCurrentPage(1);
    };

    const handleStatusChange = (
        value
    ) => {
        setSelectedStatus(value);
        setCurrentPage(1);
    };

    const handleReset = () => {
        setKeyword("");
        setSelectedStatus(
            STATUS_ALL
        );
        setCurrentPage(1);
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
                        users.length
                    }
                    activeUsers={
                        activeUsers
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
                        filteredUsers.length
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
                    users={
                        paginatedUsers
                    }
                    loading={
                        loading
                    }
                    error={
                        error
                    }
                    page={
                        currentPage
                    }
                    pageSize={
                        PAGE_SIZE
                    }
                    totalItems={
                        filteredUsers.length
                    }
                    onPageChange={
                        setCurrentPage
                    }
                    onRetry={
                        loadUsers
                    }
                    onView={
                        setSelectedCustomer
                    }
                />
            </div>
        </div>
    );
};

export default UsersPage;
