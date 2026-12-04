import { useEffect, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
    AlertCircle,
    ChevronRight,
    FileCheck2,
} from "lucide-react";

import { getAdminComplaintsPage } from "../../../api/ComplaintApi";
import { getPendingProviderRequests } from "../../../api/ProviderApi";

// Khiếu nại cần admin xử lý (WAITING_PROVIDER_RESPONSE đang chờ nhà cung cấp nên không tính).
const COMPLAINT_NEEDS_ADMIN = ["PENDING", "UNDER_REVIEW"];

// Cộng số đếm theo trạng thái do server trả về
const sumCounts = (data, statuses) =>
    data.counts
        .filter((item) => statuses.includes(item.status))
        .reduce((sum, item) => sum + Number(item.total), 0);

const tones = {
    amber: {
        icon: "bg-amber-50 text-amber-600",
        badge: "bg-amber-50 text-amber-700",
    },

    rose: {
        icon: "bg-rose-50 text-rose-600",
        badge: "bg-rose-50 text-rose-700",
    },

    slate: {
        icon: "bg-slate-100 text-slate-600",
        badge: "bg-slate-100 text-slate-600",
    },
};

const PendingActions = () => {
    const navigate = useNavigate();

    // null = chưa có số (đang tải hoặc lỗi) -> hiện "—".
    const [counts, setCounts] = useState({
        registrations: null,
        complaints: null,
    });

    useEffect(() => {
        let ignore = false;

        const load = async () => {
            const token = localStorage.getItem("token");

            // Gọi song song; một API lỗi không làm hỏng các dòng còn lại.
            const [registrations, complaints] =
                await Promise.allSettled([
                    getPendingProviderRequests(),
                    // Chỉ cần số đếm nên lấy 1 dòng
                    getAdminComplaintsPage(token, { size: 1 }),
                ]);

            if (ignore) return;

            const next = {
                registrations: null,
                complaints: null,
            };

            if (
                registrations.status === "fulfilled" &&
                Array.isArray(registrations.value)
            ) {
                next.registrations = registrations.value.length;
            }

            if (
                complaints.status === "fulfilled" &&
                Array.isArray(complaints.value?.counts)
            ) {
                next.complaints = sumCounts(
                    complaints.value,
                    COMPLAINT_NEEDS_ADMIN,
                );
            }

            [registrations, complaints].forEach((result) => {
                if (result.status === "rejected") {
                    console.error(
                        "Không tải được dữ liệu cần xử lý:",
                        result.reason,
                    );
                }
            });

            setCounts(next);
        };

        load();

        return () => {
            ignore = true;
        };
    }, []);

    const items = [
        {
            title: "Đăng ký kinh doanh",
            description: "Hồ sơ chờ duyệt",
            count: counts.registrations,
            icon: FileCheck2,
            tone: "amber",
            to: "/admin/business/registrations",
        },
        {
            title: "Khiếu nại",
            description: "Case chưa xử lý",
            count: counts.complaints,
            icon: AlertCircle,
            tone: "slate",
            to: "/admin/complaints",
        },
    ];

    return (
        <section className="h-full overflow-hidden rounded-lg border border-slate-200 bg-white">

            {/* HEADER */}
            <div className="border-b border-slate-100 px-5 py-4">
                <h2 className="text-sm font-semibold text-slate-900">
                    Cần xử lý
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Các tác vụ đang chờ quản trị viên
                </p>
            </div>

            {/* LIST */}
            <div className="divide-y divide-slate-100">
                {items.map((item) => {
                    const Icon = item.icon;

                    const tone = tones[item.tone];

                    return (
                        <button
                            key={item.title}
                            type="button"
                            onClick={() => navigate(item.to)}
                            className="
                                group
                                flex
                                w-full
                                items-center
                                gap-3
                                px-5
                                py-3.5
                                text-left
                                transition-colors
                                hover:bg-slate-50/60
                            "
                        >
                            <div
                                className={`
                                    flex
                                    h-9
                                    w-9
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-md
                                    ${tone.icon}
                                `}
                            >
                                <Icon
                                    size={16}
                                    strokeWidth={1.8}
                                />
                            </div>

                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium text-slate-800">
                                    {item.title}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {item.description}
                                </p>
                            </div>

                            <span
                                className={`
                                    min-w-[28px]
                                    rounded-full
                                    px-2
                                    py-1
                                    text-center
                                    text-xs
                                    font-semibold
                                    ${tone.badge}
                                `}
                            >
                                {item.count ?? "—"}
                            </span>

                            <ChevronRight
                                size={15}
                                className="text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-500"
                            />
                        </button>
                    );
                })}
            </div>
        </section>
    );
};

export default PendingActions;
