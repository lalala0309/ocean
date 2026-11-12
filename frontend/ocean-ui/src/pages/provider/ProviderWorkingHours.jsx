
import { useEffect, useState } from "react";
import {
    CalendarDays,
    Clock3,
    RotateCcw,
    Save,
    Pencil,
    CheckCircle2,
    Info,
} from "lucide-react";

import {
    getProviderWorkingHours,
    updateProviderWorkingHours,
} from "../../api/ProviderApi";

import { useAuth } from "../../context/AuthContext";

// =====================================================
// CONSTANTS
// =====================================================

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

const createDefaultSchedule = () =>
    DAYS.map((day) => ({
        ...day,
        openTime: "08:00",
        closeTime: "20:00",
        isClosed: false,
    }));

const mapWorkingHours = (data) =>
    DAYS.map((day) => {
        const found = data.find(
            (item) =>
                Number(item.dayOfWeek) === day.dayOfWeek
        );

        return {
            ...day,
            workingHourId: found?.workingHourId ?? null,
            openTime: found?.openTime
                ? found.openTime.slice(0, 5)
                : "08:00",
            closeTime: found?.closeTime
                ? found.closeTime.slice(0, 5)
                : "20:00",
            isClosed: found?.isClosed ?? false,
        };
    });

// =====================================================
// PROVIDER WORKING HOURS
// =====================================================

export default function ProviderWorkingHours() {
    const { user } = useAuth();

    const [loading, setLoading] = useState(true);
    const [isEditing, setIsEditing] = useState(false);
    const [saving, setSaving] = useState(false);

    const [workingHours, setWorkingHours] = useState(
        createDefaultSchedule()
    );

    // =================================================
    // LOAD WORKING HOURS
    // =================================================

    useEffect(() => {
        if (!user?.authId) return;

        let cancelled = false;

        const loadWorkingHours = async () => {
            try {
                setLoading(true);

                const data = await getProviderWorkingHours(
                    user.authId
                );

                if (!cancelled) {
                    setWorkingHours(mapWorkingHours(data));
                }
            } catch (error) {
                console.error(
                    "Lỗi tải lịch hoạt động:",
                    error
                );
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadWorkingHours();

        return () => {
            cancelled = true;
        };
    }, [user?.authId]);

    // =================================================
    // CHANGE DAY STATUS
    // =================================================

    const handleToggleDay = (dayOfWeek) => {
        if (!isEditing || saving) return;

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

    // =================================================
    // CHANGE TIME
    // =================================================

    const handleTimeChange = (
        dayOfWeek,
        field,
        value
    ) => {
        if (!isEditing || saving) return;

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

    // =================================================
    // RESET DEFAULT
    // =================================================

    const handleResetDefault = () => {
        if (!isEditing || saving) return;

        setWorkingHours(createDefaultSchedule());
    };

    // =================================================
    // EDIT / SAVE
    // =================================================

    const handleEditOrSave = async () => {
        if (saving) return;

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

            setWorkingHours(mapWorkingHours(data));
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

    // =================================================
    // SUMMARY
    // =================================================

    const activeDays = workingHours.filter(
        (item) => !item.isClosed
    ).length;

    const closedDays = DAYS.length - activeDays;

    // =================================================
    // LOADING
    // =================================================

    if (loading) {
        return (
            <div className="min-h-full bg-[#F5EFEB] px-4 py-4 xl:px-5">
                <div className="max-w-[1440px] mx-auto">
                    <div className="bg-white border border-[#DDE5EC] rounded-lg shadow-sm px-5 py-10 text-center text-[11px] font-medium text-[#587C8D]">
                        Đang tải lịch hoạt động...
                    </div>
                </div>
            </div>
        );
    }

    // =================================================
    // MAIN UI
    // =================================================

    return (
        <div className="min-h-full bg-[#F5EFEB] px-4 pt-3 pb-5 xl:px-5">
            <div className="max-w-[1440px] mx-auto space-y-3.5">

                {/* =====================================
                    PAGE HEADER
                ===================================== */}

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#CBD9E6]">

                    <div className="min-w-0">
                        <div className="flex items-center gap-2">
                            <CalendarDays
                                size={17}
                                className="text-[#587C8D] shrink-0"
                            />

                            <h1 className="text-[18px] font-bold text-[#2F416D] leading-tight">
                                Lịch hoạt động
                            </h1>
                        </div>

                        <p className="mt-1 text-[10px] leading-relaxed text-[#587C8D]">
                            Thiết lập thời gian hoạt động cố định
                            của cửa hàng theo từng ngày trong tuần.
                        </p>
                    </div>

                    {/* ACTION BUTTONS */}

                    <div className="flex flex-wrap items-center gap-2 shrink-0">

                        <button
                            type="button"
                            onClick={handleResetDefault}
                            disabled={!isEditing || saving}
                            className="
                                inline-flex h-8 items-center
                                justify-center gap-1.5
                                rounded-md border border-[#CBD9E6]
                                bg-white px-3
                                text-[10px] font-semibold
                                text-[#587C8D]
                                hover:bg-[#F3F8FC]
                                transition-colors
                                disabled:opacity-45
                                disabled:cursor-not-allowed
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
                                inline-flex h-8 items-center
                                justify-center gap-1.5
                                rounded-md bg-[#2F416D]
                                px-3.5 text-white
                                text-[10px] font-semibold
                                hover:bg-[#587C8D]
                                shadow-sm transition-colors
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

                {/* =====================================
                    SCHEDULE CARD
                ===================================== */}

                <section className="bg-white border border-[#DDE5EC] rounded-lg shadow-sm overflow-hidden">

                    {/* CARD HEADER */}

                    <div className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#DDE5EC] bg-gradient-to-r from-white to-[#F7FAFC]">

                        <div className="flex items-center gap-2.5">

                            <div className="w-8 h-8 rounded-md bg-[#E8F0FB] text-[#2F416D] flex items-center justify-center shrink-0">
                                <Clock3 size={16} />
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

                        <div className="flex flex-wrap items-center gap-1.5">

                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#D8E8E1] bg-[#F0F8F4] px-2.5 py-1 text-[10px] font-semibold text-[#38805D]">
                                <CheckCircle2 size={12} />
                                {activeDays} ngày hoạt động
                            </span>

                            <span className="inline-flex items-center gap-1.5 rounded-md border border-[#EADDD4] bg-[#FBF5F0] px-2.5 py-1 text-[10px] font-semibold text-[#9A6A3A]">
                                <Clock3 size={12} />
                                {closedDays} ngày nghỉ
                            </span>
                        </div>
                    </div>

                    {/* =====================================
                        TABLE HEADER - DESKTOP
                    ===================================== */}

                    <div className="
                        hidden md:grid
                        grid-cols-[minmax(110px,1.1fr)_minmax(120px,1fr)_minmax(130px,1.25fr)_minmax(130px,1.25fr)_90px]
                        items-center gap-3
                        px-4 py-2.5
                        bg-[#F5EFEB]/55
                        border-b border-[#DDE5EC]
                        text-[10px] font-semibold
                        text-[#587C8D]
                    ">
                        <div>Ngày trong tuần</div>

                        <div className="text-center">
                            Trạng thái
                        </div>

                        <div className="text-center">
                            Giờ mở cửa
                        </div>

                        <div className="text-center">
                            Giờ đóng cửa
                        </div>

                        <div className="text-center">
                            Bật / Tắt
                        </div>
                    </div>

                    {/* =====================================
                        WEEKLY SCHEDULE ROWS
                    ===================================== */}

                    <div className="divide-y divide-[#E5EDF3]">
                        {workingHours.map((item) => {
                            const isActive = !item.isClosed;

                            return (
                                <div
                                    key={item.dayOfWeek}
                                    className={`
                                        grid grid-cols-1
                                        md:grid-cols-[minmax(110px,1.1fr)_minmax(120px,1fr)_minmax(130px,1.25fr)_minmax(130px,1.25fr)_90px]
                                        items-center
                                        gap-3 md:gap-3
                                        px-4 py-3
                                        transition-colors
                                        ${
                                            item.isClosed
                                                ? "bg-[#FBFCFD]"
                                                : "bg-white hover:bg-[#F9FBFD]"
                                        }
                                    `}
                                >

                                    {/* DAY */}

                                    <div className="flex items-center justify-between md:justify-start gap-2">
                                        <span className="text-[11px] font-semibold text-[#2F416D]">
                                            {item.label}
                                        </span>

                                        <span className="md:hidden text-[9px] text-[#8AA0AC]">
                                            Hằng tuần
                                        </span>
                                    </div>

                                    {/* STATUS */}

                                    <div className="flex items-center justify-between md:justify-center gap-2">

                                        <span className="md:hidden text-[10px] text-[#587C8D]">
                                            Trạng thái
                                        </span>

                                        {isActive ? (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF7F0] px-2.5 py-1 text-[9px] font-semibold text-[#32835B]">
                                                <span className="w-1.5 h-1.5 rounded-full bg-[#32835B]" />
                                                Hoạt động
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF4E8] px-2.5 py-1 text-[9px] font-semibold text-[#B97936]">
                                                Nghỉ
                                            </span>
                                        )}
                                    </div>

                                    {/* OPEN TIME */}

                                    <div className="flex items-center justify-between md:justify-center gap-2">

                                        <span className="md:hidden text-[10px] text-[#587C8D]">
                                            Giờ mở cửa
                                        </span>

                                        <TimeSelect
                                            value={item.openTime}
                                            disabled={
                                                !isEditing ||
                                                saving ||
                                                item.isClosed
                                            }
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

                                    <div className="flex items-center justify-between md:justify-center gap-2">

                                        <span className="md:hidden text-[10px] text-[#587C8D]">
                                            Giờ đóng cửa
                                        </span>

                                        <TimeSelect
                                            value={item.closeTime}
                                            disabled={
                                                !isEditing ||
                                                saving ||
                                                item.isClosed
                                            }
                                            onChange={(value) =>
                                                handleTimeChange(
                                                    item.dayOfWeek,
                                                    "closeTime",
                                                    value
                                                )
                                            }
                                        />
                                    </div>

                                    {/* TOGGLE */}

                                    <div className="flex items-center justify-between md:justify-center gap-2">

                                        <span className="md:hidden text-[10px] text-[#587C8D]">
                                            Hoạt động
                                        </span>

                                        <button
                                            type="button"
                                            role="switch"
                                            aria-checked={isActive}
                                            aria-label={
                                                item.isClosed
                                                    ? `Bật hoạt động ${item.label}`
                                                    : `Đặt ${item.label} thành ngày nghỉ`
                                            }
                                            onClick={() =>
                                                handleToggleDay(
                                                    item.dayOfWeek
                                                )
                                            }
                                            disabled={
                                                !isEditing || saving
                                            }
                                            className={`
                                                relative w-9 h-5
                                                shrink-0 rounded-full
                                                transition-colors
                                                focus-visible:outline-none
                                                focus-visible:ring-2
                                                focus-visible:ring-[#587C8D]/40
                                                focus-visible:ring-offset-2
                                                ${
                                                    !isEditing || saving
                                                        ? "cursor-not-allowed opacity-70"
                                                        : "cursor-pointer"
                                                }
                                                ${
                                                    isActive
                                                        ? "bg-[#587C8D]"
                                                        : "bg-[#C9D2D8]"
                                                }
                                            `}
                                        >
                                            <span
                                                className={`
                                                    absolute top-[3px]
                                                    w-3.5 h-3.5
                                                    rounded-full bg-white
                                                    shadow-sm
                                                    transition-all
                                                    ${
                                                        isActive
                                                            ? "left-[19px]"
                                                            : "left-[3px]"
                                                    }
                                                `}
                                            />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* =====================================
                        FOOTER
                    ===================================== */}

                    <div className="px-4 py-3 bg-[#FBFCFD] border-t border-[#DDE5EC]">
                        <div className="flex items-start gap-2">
                            <Info
                                size={13}
                                className="text-[#587C8D] mt-0.5 shrink-0"
                            />

                            <p className="text-[10px] leading-[1.65] text-[#587C8D]">
                                Khi một ngày được đặt là nghỉ,
                                cửa hàng sẽ được xem là đóng cửa
                                trong toàn bộ ngày đó. Các thay đổi
                                chỉ có hiệu lực sau khi nhấn
                                {" "}
                                <span className="font-semibold text-[#2F416D]">
                                    Lưu thay đổi
                                </span>.
                            </p>
                        </div>
                    </div>
                </section>

                {/* =====================================
                    EDITING NOTICE
                ===================================== */}

                {isEditing && (
                    <div className="flex items-start gap-2.5 rounded-lg border border-[#D9E6F2] bg-[#EEF5FF] px-3.5 py-3">
                        <Pencil
                            size={14}
                            className="mt-0.5 shrink-0 text-[#2F416D]"
                        />

                        <div>
                            <p className="text-[11px] font-semibold text-[#2F416D]">
                                Đang chỉnh sửa lịch hoạt động
                            </p>

                            <p className="mt-0.5 text-[10px] leading-relaxed text-[#587C8D]">
                                Bạn có thể thay đổi giờ mở cửa,
                                giờ đóng cửa hoặc bật/tắt ngày
                                hoạt động. Nhấn Lưu thay đổi
                                để cập nhật lịch mới.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

// =====================================================
// TIME SELECT COMPONENT
// =====================================================

function TimeSelect({
    value,
    disabled,
    onChange,
}) {
    return (
        <select
            value={value}
            disabled={disabled}
            onChange={(event) =>
                onChange(event.target.value)
            }
            className={`
                w-[112px] sm:w-[125px]
                h-8 px-2.5
                rounded-md border
                text-[11px] font-semibold
                outline-none
                transition-colors
                focus:ring-2
                focus:ring-[#587C8D]/20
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
