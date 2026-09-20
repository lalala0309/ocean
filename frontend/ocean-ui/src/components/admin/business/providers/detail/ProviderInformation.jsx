import {
    Building2,
    CalendarDays,
    Mail,
    MapPin,
    Phone,
    UserRound,
} from "lucide-react";

const ProviderInformation = ({
    provider,
}) => {
    if (!provider) {
        return null;
    }

    return (
        <section className="rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-[#172033]">
                    Thông tin nhà cung cấp
                </h2>

                <p className="mt-0.5 text-xs text-slate-400">
                    Thông tin cơ bản và mô hình hoạt động của nhà cung cấp.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-x-8 gap-y-5 p-4 md:grid-cols-2 xl:grid-cols-3">
                <InfoItem
                    icon={UserRound}
                    label="Chủ tài khoản"
                    value={
                        provider.ownerName
                    }
                />

                <InfoItem
                    icon={Building2}
                    label="Mô hình kinh doanh"
                    value={
                        provider.type
                    }
                />

                <InfoItem
                    icon={Mail}
                    label="Email"
                    value={
                        provider.email
                    }
                />

                <InfoItem
                    icon={Phone}
                    label="Số điện thoại"
                    value={
                        provider.phone
                    }
                />

                <InfoItem
                    icon={CalendarDays}
                    label="Ngày tham gia"
                    value={
                        provider.joinDate
                    }
                />

                <InfoItem
                    icon={MapPin}
                    label="Địa chỉ"
                    value={
                        provider.address
                    }
                />
            </div>
        </section>
    );
};

const InfoItem = ({
    icon: Icon,
    label,
    value,
}) => {
    return (
        <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-slate-50">
                <Icon
                    size={15}
                    strokeWidth={1.7}
                    className="text-[#587C8D]"
                />
            </div>

            <div className="min-w-0">
                <p className="text-xs text-slate-400">
                    {label}
                </p>

                <p className="mt-0.5 break-words text-sm font-medium text-[#172033]">
                    {value ||
                        "Chưa cập nhật"}
                </p>
            </div>
        </div>
    );
};

export default ProviderInformation;
