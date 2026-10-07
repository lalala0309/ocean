import { useEffect, useState } from "react";
import {
    CalendarDays,
    Clock3,
    RotateCcw,
    Save,
    Pencil,
} from "lucide-react";

import {
    getProviderWorkingHours,
    updateProviderWorkingHours,
} from "../../api/ProviderApi";
import { useAuth } from "../../context/AuthContext";

const DAYS = [
    { dayOfWeek: 1, label: "Thứ 2" },
    { dayOfWeek: 2, label: "Thứ 3" },
    { dayOfWeek: 3, label: "Thứ 4" },
    { dayOfWeek: 4, label: "Thứ 5" },
    { dayOfWeek: 5, label: "Thứ 6" },
    { dayOfWeek: 6, label: "Thứ 7" },
    { dayOfWeek: 7, label: "Chủ nhật" },
];

const createTimeOptions = () => {
    const options = [];

    for (let hour = 0; hour < 24; hour++) {
        for (let minute = 0; minute < 60; minute += 30) {
            const h = String(hour).padStart(2, "0");
            const m = String(minute).padStart(2, "0");

            options.push(`${h}:${m}`);
        }
    }

    return options;
};

const TIME_OPTIONS = createTimeOptions();

export default function ProviderWorkingHours() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);
    const createDefaultSchedule = () =>
        DAYS.map((day) => ({
            ...day,
            openTime: "08:00",
            closeTime: "20:00",
            isClosed: false,
        }));

    const [workingHours, setWorkingHours] = useState(
        createDefaultSchedule()
    );

    useEffect(() => {
        if (!user?.authId) return;

        const loadWorkingHours = async () => {
            try {
                setLoading(true);

                const data = await getProviderWorkingHours(
                    user.authId
                );

                const mapped = DAYS.map((day) => {
                    const found = data.find(
                        (item) =>
                            Number(item.dayOfWeek) ===
                            Number(day.dayOfWeek)
                    );

                    return {
                        ...day,
                        workingHourId:
                            found?.workingHourId ?? null,

                        openTime:
                            found?.openTime
                                ? found.openTime.slice(0, 5)
                                : "08:00",

                        closeTime:
                            found?.closeTime
                                ? found.closeTime.slice(0, 5)
                                : "20:00",

                        isClosed:
                            found?.isClosed ?? false,
                    };
                });

                setWorkingHours(mapped);
            } catch (error) {
                console.error(
                    "Lỗi tải lịch hoạt động:",
                    error
                );
            } finally {
                setLoading(false);
            }
        };

        loadWorkingHours();
    }, [user?.authId]);

    const handleToggleDay = (dayOfWeek) => {
        setWorkingHours((current) =>
            current.map((item) =>
                item.dayOfWeek === dayOfWeek
                    ? {
                          ...item,
                          isClosed: !item.isClosed,
                      }
                    : item
            )
        );
    };

    const handleTimeChange = (
        dayOfWeek,
        field,
        value
    ) => {
        setWorkingHours((current) =>
            current.map((item) =>
                item.dayOfWeek === dayOfWeek
                    ? {
                          ...item,
                          [field]: value,
                      }
                    : item
            )
        );
    };

    const handleResetDefault = () => {
        setWorkingHours(
            createDefaultSchedule()
        );
    };

    const handleEditOrSave = async () => {
        if (!isEditing) {
            setIsEditing(true);
            return;
        }

        for (const item of workingHours) {
            if (
                !item.isClosed &&
                item.openTime >= item.closeTime
            ) {
                alert(
                    `${item.label}: Giờ mở cửa phải sớm hơn giờ đóng cửa.`
                );
                return;
            }
        }

        try {
            setSaving(true);

            const payload = workingHours.map((item) => ({
                dayOfWeek: item.dayOfWeek,
                openTime: item.isClosed
                    ? null
                    : item.openTime,
                closeTime: item.isClosed
                    ? null
                    : item.closeTime,
                isClosed: item.isClosed,
            }));

            const data = await updateProviderWorkingHours(
                user.authId,
                payload
            );

            const mapped = DAYS.map((day) => {
                const found = data.find(
                    (item) =>
                        Number(item.dayOfWeek) ===
                        Number(day.dayOfWeek)
                );

                return {
                    ...day,
                    workingHourId:
                        found?.workingHourId ?? null,
                    openTime:
                        found?.openTime
                            ? found.openTime.slice(0, 5)
                            : "08:00",
                    closeTime:
                        found?.closeTime
                            ? found.closeTime.slice(0, 5)
                            : "20:00",
                    isClosed:
                        found?.isClosed ?? false,
                };
            });

            setWorkingHours(mapped);
            setIsEditing(false);

            alert("Đã lưu lịch hoạt động thành công.");
        } catch (error) {
            console.error(
                "Lỗi lưu lịch hoạt động:",
                error
            );

            alert(
                error?.response?.data?.message ||
                "Không thể lưu lịch hoạt động. Vui lòng thử lại."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-full bg-[#F5EFEB] px-5 py-4">
                <div className="max-w-7xl mx-auto">
                    <div className="bg-white border border-[#D9E6F2] rounded-xl shadow-sm px-4 py-10 text-center text-[11px] font-semibold text-[#78909C]">
                        Đang tải lịch hoạt động...
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-full bg-[#F5EFEB] px-5 py-4">
            <div className="max-w-7xl mx-auto">

                {/* =========================
                    PAGE HEADER
                ========================= */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 pb-3 border-b border-[#CBD9E6]">
                    <div>
                        <div className="flex items-center gap-2">
                            <CalendarDays
                                size={18}
                                className="text-[#587C8D]"
                            />

                            <h1 className="text-lg font-black text-[#2F416D]">
                                Lịch hoạt động
                            </h1>
                        </div>

                        <p className="mt-0.5 text-[11px] text-[#587C8D]">
                            Thiết lập thời gian hoạt động cố định của cửa hàng theo từng ngày trong tuần.
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={handleResetDefault}
                            disabled={!isEditing || saving}
                            className="
                                h-8 px-3
                                flex items-center gap-1.5
                                rounded-lg
                                border border-[#CBD9E6]
                                bg-white
                                text-[#587C8D]
                                text-[11px] font-semibold
                                hover:bg-[#F3F8FC]
                                transition
                                disabled:opacity-50
                                disabled:cursor-not-allowed
                                disabled:hover:bg-white
                            "
                        >
                            <RotateCcw size={13} />
                            Khôi phục mặc định
                        </button>

                        <button
                            type="button"
                            onClick={handleEditOrSave}
                            disabled={saving}
                            className="
                                h-8 px-4
                                flex items-center gap-1.5
                                rounded-lg
                                bg-[#2F416D]
                                text-white
                                text-[11px] font-bold
                                hover:bg-[#587C8D]
                                transition
                                shadow-sm
                                disabled:opacity-60
                                disabled:cursor-not-allowed
                            "
                        >
                            {isEditing ? (
                                <>
                                    <Save size={13} />
                                    {saving
                                        ? "Đang lưu..."
                                        : "Lưu thay đổi"}
                                </>
                            ) : (
                                <>
                                    <Pencil size={13} />
                                    Chỉnh sửa
                                </>
                            )}
                        </button>
                    </div>
                </div>

                {/* =========================
                    SCHEDULE CARD
                ========================= */}
                <section className="mt-3 bg-white border border-[#D9E6F2] rounded-xl shadow-sm overflow-hidden">

                    {/* CARD TITLE */}
                    <div className="px-4 py-3 bg-[#F8FBFD] border-b border-[#D9E6F2] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-[#E8F0FB] flex items-center justify-center">
                                <Clock3
                                    size={16}
                                    className="text-[#2F416D]"
                                />
                            </div>

                            <div>
                                <h2 className="text-[13px] font-bold text-[#2F416D]">
                                    Lịch hoạt động hằng tuần
                                </h2>

                                <p className="text-[10px] text-[#587C8D] mt-0.5">
                                    Lịch được lặp lại mỗi tuần cho đến khi bạn thay đổi.
                                </p>
                            </div>
                        </div>

                        <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#EEF5FF] text-[#587C8D] text-[9px] font-bold">
                            Mặc định 08:00 - 20:00
                        </span>
                    </div>

                    {/* TABLE HEADER */}
                    <div className="
                        hidden md:grid
                        grid-cols-[140px_180px_minmax(180px,1fr)_minmax(180px,1fr)_90px]
                        items-center
                        px-4 py-2
                        bg-[#F5EFEB]/55
                        border-b border-[#D9E6F2]
                        text-[10px]
                        font-bold
                        text-[#587C8D]
                    ">
                        <div className="w-full text-center">Ngày</div>
                        <div className="w-full text-center">Trạng thái</div>
                        <div className="w-full text-center">Giờ mở cửa</div>
                        <div className="w-full text-center">Giờ đóng cửa</div>
                        <div className="w-full text-center">
                            Hoạt động
                        </div>
                    </div>

                    {/* ROWS */}
                    <div className="divide-y divide-[#E5EDF3]">
                        {workingHours.map((item) => (
                            <div
                                key={item.dayOfWeek}
                                className="
                                    grid
                                    grid-cols-1
                                    md:grid-cols-[140px_180px_minmax(180px,1fr)_minmax(180px,1fr)_90px]
                                    items-center
                                    gap-2 md:gap-0
                                    px-4 py-2
                                    hover:bg-[#F9FBFC]
                                    transition
                                "
                            >
                                {/* DAY */}
                                <div className="w-full md:text-center">
                                    <p className="text-[12px] font-bold text-[#172B4D]">
                                        {item.label}
                                    </p>

                                    <p className="md:hidden text-[9px] text-[#8AA0AC] mt-0.5">
                                        Lịch hoạt động trong ngày
                                    </p>
                                </div>

                                {/* STATUS */}
                                <div className="w-full flex md:justify-center">
                                    {item.isClosed ? (
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFF4E8] text-[#C97A2B] text-[9px] font-bold">
                                            Nghỉ
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[9px] font-bold">
                                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                            Hoạt động
                                        </span>
                                    )}
                                </div>

                                {/* OPEN TIME */}
                                <div className="w-full flex md:justify-center">
                                    <TimeSelect
                                        value={item.openTime}
                                        disabled={!isEditing || item.isClosed}
                                        onChange={(value) =>
                                            handleTimeChange(
                                                item.dayOfWeek,
                                                "openTime",
                                                value
                                            )
                                        }
                                    />
                                </div>

                                {/* CLOSE TIME */}
                                <div className="w-full flex md:justify-center">
                                    <TimeSelect
                                        value={item.closeTime}
                                        disabled={!isEditing || item.isClosed}
                                        onChange={(value) =>
                                            handleTimeChange(
                                                item.dayOfWeek,
                                                "closeTime",
                                                value
                                            )
                                        }
                                    />
                                </div>

                                {/* SWITCH */}
                                <div className="w-full flex justify-center">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            handleToggleDay(
                                                item.dayOfWeek
                                            )
                                        }
                                        disabled={!isEditing || saving}
                                        className={`
                                            relative
                                            w-9 h-5
                                            rounded-full
                                            transition-colors
                                            ${
                                                !isEditing || saving
                                                    ? "cursor-not-allowed opacity-70"
                                                    : "cursor-pointer"
                                            }
                                            ${
                                                item.isClosed
                                                    ? "bg-[#C9D2D8]"
                                                    : "bg-[#587C8D]"
                                            }
                                        `}
                                        aria-label={
                                            item.isClosed
                                                ? `Bật hoạt động ${item.label}`
                                                : `Đặt ${item.label} thành ngày nghỉ`
                                        }
                                    >
                                        <span
                                            className={`
                                                absolute
                                                top-[3px]
                                                w-3.5 h-3.5
                                                rounded-full
                                                bg-white
                                                shadow-sm
                                                transition-all
                                                ${
                                                    item.isClosed
                                                        ? "left-[3px]"
                                                        : "left-[19px]"
                                                }
                                            `}
                                        />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* FOOTER NOTE */}
                    <div className="px-4 py-2.5 bg-[#FBFCFD] border-t border-[#D9E6F2]">
                        <p className="text-[9px] text-[#78909C]">
                            Khi một ngày được đặt là nghỉ, cửa hàng sẽ được xem là đóng cửa trong toàn bộ ngày đó. Thay đổi chỉ có hiệu lực sau khi lưu.
                        </p>
                    </div>
                </section>
            </div>
        </div>
    );
}

function TimeSelect({
    value,
    disabled,
    onChange,
}) {
    return (
        <select
            value={value}
            disabled={disabled}
            onChange={(e) =>
                onChange(e.target.value)
            }
            className={`
                w-full max-w-[140px]
                h-8 px-2.5
                rounded-lg
                border
                text-[11px] font-semibold
                outline-none
                transition
                ${
                    disabled
                        ? "bg-[#F4F6F8] border-[#E2E7EA] text-[#A6B1B8] cursor-not-allowed"
                        : "bg-white border-[#CBD9E6] text-[#2F416D] hover:border-[#9CB6C3] focus:border-[#587C8D]"
                }
            `}
        >
            {TIME_OPTIONS.map((time) => (
                <option
                    key={time}
                    value={time}
                >
                    {time}
                </option>
            ))}
        </select>
    );
}