import {
    ArrowLeft,
    CalendarDays,
    Mail,
    MapPin,
    Phone,
    ReceiptText,
    ShoppingBag,
    UserRound,
} from "lucide-react";

import UserAvatar from "./UserAvatar";
import UserStatusBadge from "./UserStatusBadge";

const CustomerDetail = ({
    customer,
    onBack,
}) => {
    return (
        <div className="space-y-2">

            <div className="border-b border-slate-200 pb-4">
                <div className="flex items-start gap-3">
                    <button
                        type="button"
                        onClick={onBack}
                        className="
                            mt-1
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-md
                            border
                            border-slate-200
                            bg-white
                            text-slate-500
                            transition-colors
                            hover:bg-slate-50
                            hover:text-slate-900
                        "
                    >
                        <ArrowLeft
                            size={17}
                            strokeWidth={1.8}
                        />
                    </button>

                    <div>
                        <div className="mb-1.5 flex items-center gap-2 text-xs font-medium text-slate-400">
                            <span>
                                Người dùng
                            </span>

                            <span className="text-slate-300">
                                /
                            </span>

                            <span className="text-slate-600">
                                {
                                    customer.id
                                }
                            </span>
                        </div>

                        <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-slate-900">
                            Hồ sơ khách hàng
                        </h1>

                        <p className="mt-1.5 text-sm text-slate-500">
                            Xem thông tin tài khoản và hoạt động của khách hàng.
                        </p>
                    </div>
                </div>
            </div>

            <section className="rounded-lg border border-slate-200 bg-white p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">

                    <div className="flex items-center gap-4">
                        <UserAvatar
                            avatarUrl={
                                customer.avatarUrl
                            }
                            name={
                                customer.name
                            }
                            size="lg"
                        />

                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">
                                {
                                    customer.name
                                }
                            </h2>

                            <p className="mt-1 font-mono text-xs font-medium text-[#587C8D]">
                                {
                                    customer.id
                                }
                            </p>
                        </div>
                    </div>

                    <UserStatusBadge
                        status={
                            customer.status
                        }
                    />
                </div>
            </section>

            <div className="grid grid-cols-1 gap-2 lg:grid-cols-3">

                <section className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                        Thông tin tài khoản
                    </h2>

                    <div className="mt-5 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
                        <InfoItem
                            icon={
                                UserRound
                            }
                            label="Họ và tên"
                            value={
                                customer.name
                            }
                        />

                        <InfoItem
                            icon={Mail}
                            label="Email"
                            value={
                                customer.email
                            }
                        />

                        <InfoItem
                            icon={Phone}
                            label="Số điện thoại"
                            value={
                                customer.phone
                            }
                        />

                        <InfoItem
                            icon={
                                CalendarDays
                            }
                            label="Ngày tham gia"
                            value={
                                customer.joinDate
                            }
                        />

                        <InfoItem
                            icon={MapPin}
                            label="Địa chỉ"
                            value={
                                customer.address
                            }
                            fullWidth
                        />
                    </div>
                </section>

                <section className="rounded-lg border border-slate-200 bg-white p-5">
                    <h2 className="text-sm font-semibold text-slate-900">
                        Tóm tắt hoạt động
                    </h2>

                    <div className="mt-4 divide-y divide-slate-100">
                        <ActivityMetric
                            icon={
                                ShoppingBag
                            }
                            label="Đơn hoàn tất"
                            value={
                                customer.completedOrders
                            }
                        />

                        <ActivityMetric
                            icon={
                                ReceiptText
                            }
                            label="Tổng chi tiêu"
                            value={
                                customer.totalSpent
                            }
                        />
                    </div>
                </section>
            </div>
        </div>
    );
};

const InfoItem = ({
    icon: Icon,
    label,
    value,
    fullWidth = false,
}) => {
    return (
        <div
            className={
                fullWidth
                    ? "sm:col-span-2"
                    : ""
            }
        >
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <Icon
                    size={14}
                    strokeWidth={1.7}
                />

                {label}
            </div>

            <p className="mt-1.5 text-sm font-medium text-slate-700">
                {value ||
                    "Chưa cập nhật"}
            </p>
        </div>
    );
};

const ActivityMetric = ({
    icon: Icon,
    label,
    value,
}) => {
    return (
        <div className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex items-center gap-2 text-sm text-slate-500">
                <Icon
                    size={16}
                    strokeWidth={1.7}
                    className="text-[#587C8D]"
                />

                {label}
            </div>

            <span className="text-lg font-semibold text-slate-800">
                {value}
            </span>
        </div>
    );
};

export default CustomerDetail;
