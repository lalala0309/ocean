import {
    Camera,
    Check,
    Clock,
    Eye,
    EyeOff,
    Mail,
    Phone,
    ShieldCheck,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import {
    useNavigate,
} from "react-router-dom";

import {
    getProfile,
    updateProfile,
    uploadAvatar,
    uploadCover,
    getRefundAccount,
    updateRefundAccount,
} from "../../api/UserApi";

import {
    refreshMyRefundBankAccounts,
} from "../../api/PaymentRefundApi";

import {
    resolveApiUrl,
} from "../../utils/apiUrl";

import OceanPayWalletPanel from "../../components/customer/oceanpay/OceanPayWalletPanel";


export default function UserProfile() {
    const navigate = useNavigate();

    /* =========================================================
       HELPER
    ========================================================= */

    const mapGender = (gender) =>
        ({
            MALE: "Nam",
            FEMALE: "Nữ",
            OTHER: "Khác",
            Nam: "Nam",
            Nữ: "Nữ",
            Khác: "Khác",
        })[gender] || "";

    const isGoogleAccount =
        localStorage
            .getItem("userAvatar")
            ?.includes(
                "googleusercontent.com"
            ) ?? false;

    const DEFAULT_AVATAR =
        "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80";

    const DEFAULT_COVER =
        "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80";


    /* =========================================================
       USER DATA
    ========================================================= */

    const [
        userData,
        setUserData,
    ] = useState({
        full_name:
            localStorage.getItem(
                "userName"
            ) || "Người dùng",

        email:
            localStorage.getItem(
                "userEmail"
            ) || "",

        avatar_url:
            localStorage.getItem(
                "userAvatar"
            ) || DEFAULT_AVATAR,

        cover_url:
            DEFAULT_COVER,

        role_id:
            localStorage.getItem(
                "userRoleDisplay"
            ) || "Khách hàng",

        phone: "",
        gender: "",
        date_of_birth: "",

        created_at:
            "24/01/2025",

        status:
            "HOẠT ĐỘNG",

        email_verified:
            true,

        phone_verified:
            false,

        last_login_at:
            "27/05/2026 00:15",

        stats: {
            total_bookings:
                48,

            total_spending:
                "18.450.000đ",

            total_reviews:
                12,

            total_favorites:
                9,

            reputation_score:
                95,

            cancellation_rate:
                "2%",
        },

        violations: [
            {
                id: 1,

                severity:
                    "Nhẹ",

                reason:
                    "Từ chối tiếp nhận dịch vụ Làm nail tại nhà",

                action:
                    "Cảnh cáo toàn hệ thống & Trừ 5 điểm uy tín",

                unlock_at:
                    "Không áp dụng",

                is_active:
                    false,
            },

            {
                id: 2,

                severity:
                    "Vừa",

                reason:
                    "Sử dụng ngôn từ không phù hợp trong khu vực bình luận của Dịch vụ nấu ăn.",

                action:
                    "Khóa quyền bình luận và đánh giá dịch vụ trong 7 ngày",

                unlock_at:
                    "03/06/2026 12:00",

                is_active:
                    true,
            },
        ],
    });


    /* =========================================================
       UI STATE
    ========================================================= */

    const [
        activeTab,
        setActiveTab,
    ] = useState(
        "account"
    );

    const [
        isEditingBasic,
        setIsEditingBasic,
    ] = useState(false);

    const [
        showFullPhone,
        setShowFullPhone,
    ] = useState(false);

    const [
        basicForm,
        setBasicForm,
    ] = useState({
        ...userData,
    });

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        refundForm,
        setRefundForm,
    ] = useState({
        bankCode: "",
        accountNumber: "",
        accountName: "",
    });

    const [
        avatarFile,
        setAvatarFile,
    ] = useState(null);

    const [
        coverFile,
        setCoverFile,
    ] = useState(null);


    /* =========================================================
       LOAD PROFILE
    ========================================================= */

    useEffect(() => {
        const fetchProfile =
            async () => {
                try {
                    const token =
                        localStorage.getItem(
                            "token"
                        );

                    if (!token) {
                        navigate(
                            "/login"
                        );

                        return;
                    }

                    const data =
                        await getProfile(
                            token
                        );

                    const authId =
                        Number(
                            localStorage.getItem(
                                "authId"
                            )
                        );

                    const refund =
                        await getRefundAccount(
                            token,
                            authId
                        );

                    const updated = {
                        full_name:
                            data.fullName ||
                            localStorage.getItem(
                                "userName"
                            ) ||
                            "",

                        email:
                            data.email ||
                            localStorage.getItem(
                                "userEmail"
                            ) ||
                            "",

                        avatar_url:
                            data.avatarUrl ||
                            localStorage.getItem(
                                "userAvatar"
                            ) ||
                            DEFAULT_AVATAR,

                        cover_url:
                            data.coverUrl ||
                            DEFAULT_COVER,

                        phone:
                            data.phone ||
                            "",

                        gender:
                            mapGender(
                                data.gender
                            ),

                        date_of_birth:
                            data.dateOfBirth ||
                            "",

                        status:
                            data.status ===
                            "ACTIVE"
                                ? "HOẠT ĐỘNG"
                                : data.status ||
                                  "HOẠT ĐỘNG",

                        created_at:
                            data.createdAt
                                ? new Date(
                                      data.createdAt
                                  ).toLocaleDateString(
                                      "vi-VN",
                                      {
                                          day:
                                              "2-digit",

                                          month:
                                              "2-digit",

                                          year:
                                              "numeric",
                                      }
                                  )
                                : "Chưa xác định",
                    };

                    setUserData(
                        (
                            previous
                        ) => ({
                            ...previous,

                            ...updated,

                            stats: {
                                ...previous.stats,

                                reputation_score:
                                    data.reputationScore ??
                                    100,
                            },
                        })
                    );

                    setBasicForm(
                        (
                            previous
                        ) => ({
                            ...previous,

                            ...updated,
                        })
                    );

                    setRefundForm({
                        bankCode:
                            refund
                                ?.bankCode ||
                            "",

                        accountNumber:
                            refund
                                ?.accountNumber ||
                            "",

                        accountName:
                            refund
                                ?.accountName ||
                            "",
                    });
                } catch (
                    error
                ) {
                    if (
                        error
                            .response
                            ?.status ===
                            401 ||
                        error
                            .response
                            ?.status ===
                            403
                    ) {
                        localStorage.clear();

                        navigate(
                            "/login"
                        );

                        return;
                    }

                    console.error(
                        "Lỗi load profile:",
                        error
                    );
                }
            };

        fetchProfile();
    }, [navigate]);


    /* =========================================================
       AVATAR / COVER
    ========================================================= */

    const handleFileChange = (
        event,
        field
    ) => {
        if (
            isGoogleAccount &&
            field ===
                "avatar_url"
        ) {
            return;
        }

        const file =
            event.target
                .files?.[0];

        if (!file) {
            return;
        }

        const previewUrl =
            URL.createObjectURL(
                file
            );

        setUserData(
            (previous) => ({
                ...previous,

                [field]:
                    previewUrl,
            })
        );

        if (
            field ===
            "avatar_url"
        ) {
            setAvatarFile(
                file
            );
        }

        if (
            field ===
            "cover_url"
        ) {
            setCoverFile(
                file
            );
        }
    };


    /* =========================================================
       PHONE
    ========================================================= */

    const formatPhone = (
        phone
    ) => {
        if (!phone) {
            return "";
        }

        if (
            showFullPhone
        ) {
            return phone;
        }

        return phone.replace(
            /(\d{4})(\d{3})(\d{3})/,
            "$1***$3"
        );
    };


    /* =========================================================
       SAVE BASIC PROFILE
    ========================================================= */

    const handleSaveBasicInfo =
        async () => {
            setLoading(true);

            try {
                const token =
                    localStorage.getItem(
                        "token"
                    );

                const payload =
                    {};

                if (
                    !isGoogleAccount
                ) {
                    if (
                        basicForm.full_name
                    ) {
                        payload.fullName =
                            basicForm.full_name;
                    }

                    if (
                        basicForm.email
                    ) {
                        payload.email =
                            basicForm.email;
                    }
                }

                if (
                    basicForm.phone
                ) {
                    payload.phone =
                        basicForm.phone;
                }

                if (
                    basicForm.gender
                ) {
                    payload.gender =
                        basicForm.gender;
                }

                if (
                    basicForm.date_of_birth
                ) {
                    payload.dateOfBirth =
                        basicForm.date_of_birth;
                }

                const data =
                    await updateProfile(
                        token,
                        payload
                    );

                let avatarResult =
                    null;

                let coverResult =
                    null;

                if (
                    avatarFile
                ) {
                    avatarResult =
                        await uploadAvatar(
                            token,
                            avatarFile
                        );
                }

                if (
                    coverFile
                ) {
                    coverResult =
                        await uploadCover(
                            token,
                            coverFile
                        );
                }

                setUserData(
                    (
                        previous
                    ) => ({
                        ...previous,

                        full_name:
                            data.fullName ||
                            previous.full_name,

                        email:
                            data.email ||
                            previous.email,

                        phone:
                            data.phone ||
                            previous.phone,

                        gender:
                            mapGender(
                                data.gender
                            ) ||
                            previous.gender,

                        date_of_birth:
                            data.dateOfBirth ||
                            previous.date_of_birth,

                        avatar_url:
                            avatarResult
                                ?.avatarUrl ||
                            data.avatarUrl ||
                            previous.avatar_url,

                        cover_url:
                            coverResult
                                ?.coverUrl ||
                            data.coverUrl ||
                            previous.cover_url,
                    })
                );

                const finalAvatarUrl =
                    avatarResult
                        ?.avatarUrl ||
                    data.avatarUrl ||
                    userData.avatar_url;

                if (
                    finalAvatarUrl
                ) {
                    localStorage.setItem(
                        "userAvatar",
                        finalAvatarUrl
                    );
                }

                setAvatarFile(
                    null
                );

                setCoverFile(
                    null
                );

                if (
                    data.fullName
                ) {
                    localStorage.setItem(
                        "fullName",
                        data.fullName
                    );

                    localStorage.setItem(
                        "userName",
                        data.fullName
                    );
                }

                if (
                    data.email
                ) {
                    localStorage.setItem(
                        "userEmail",
                        data.email
                    );
                }

                window.dispatchEvent(
                    new Event(
                        "storage"
                    )
                );

                setIsEditingBasic(
                    false
                );
            } catch (
                error
            ) {
                if (
                    error
                        .response
                        ?.status ===
                        401 ||
                    error
                        .response
                        ?.status ===
                        403
                ) {
                    localStorage.clear();

                    navigate(
                        "/login"
                    );

                    return;
                }

                console.error(
                    "Lỗi cập nhật:",
                    error
                );

                alert(
                    error
                        .response
                        ?.data
                        ?.error ||
                        "Cập nhật thất bại!"
                );
            } finally {
                setLoading(
                    false
                );
            }
        };


    /* =========================================================
       REFUND ACCOUNT
    ========================================================= */

    const handleSaveRefundAccount =
        async () => {
            try {
                const token =
                    localStorage.getItem(
                        "token"
                    );

                await updateRefundAccount(
                    token,
                    {
                        bankCode:
                            refundForm.bankCode,

                        accountNumber:
                            refundForm.accountNumber,

                        accountName:
                            refundForm.accountName,
                    }
                );

                await refreshMyRefundBankAccounts();

                alert(
                    "Đã cập nhật tài khoản hoàn tiền thành công."
                );
            } catch (
                error
            ) {
                console.error(
                    error
                );

                alert(
                    error
                        .response
                        ?.data
                        ?.message ||
                        "Cập nhật thất bại."
                );
            }
        };


    /* =========================================================
       RENDER
    ========================================================= */

    return (
        <div className="w-full min-h-screen bg-[#f8fafc] text-navy pb-12">

            {/* =================================================
                COVER
            ================================================= */}

            <div className="w-full h-52 md:h-64 relative bg-navy/20 select-none group">

                <img
                    src={resolveApiUrl(
                        userData.cover_url,
                        DEFAULT_COVER
                    )}
                    alt="Ảnh bìa"
                    className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-navy/40 to-transparent" />

                <label
                    className="
                        absolute
                        bottom-3
                        right-4
                        bg-navy/70
                        hover:bg-navy
                        text-[11px]
                        font-bold
                        text-white
                        px-2.5
                        py-1.5
                        rounded-lg
                        flex
                        items-center
                        gap-1.5
                        cursor-pointer
                        transition-all
                        shadow-sm
                        backdrop-blur-xs
                    "
                >
                    <Camera
                        size={
                            13
                        }
                    />

                    <span>
                        Thay đổi ảnh bìa
                    </span>

                    <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(
                            event
                        ) =>
                            handleFileChange(
                                event,
                                "cover_url"
                            )
                        }
                    />
                </label>
            </div>


            {/* =================================================
                MAIN
            ================================================= */}

            <div className="max-w-6xl mx-auto px-4 sm:px-6 -mt-16 relative z-20">

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

                    {/* =========================================
                        LEFT PROFILE
                    ========================================= */}

                    <div className="lg:col-span-4 bg-white border border-sky/15 rounded-xl p-5 shadow-lg relative">

                        {/* AVATAR */}

                        <div className="relative w-28 h-28 mx-auto -mt-14 mb-3 select-none">

                            <img
                                src={resolveApiUrl(
                                    userData.avatar_url,
                                    DEFAULT_AVATAR
                                )}
                                alt="Ảnh đại diện"
                                referrerPolicy="no-referrer"
                                className="w-full h-full rounded-full object-cover border-4 border-white shadow-md"
                            />

                            {isEditingBasic &&
                                !isGoogleAccount && (
                                    <label
                                        className="
                                            absolute
                                            bottom-0
                                            right-0
                                            bg-teal
                                            text-white
                                            p-2
                                            rounded-full
                                            cursor-pointer
                                            hover:bg-navy
                                            transition-colors
                                            shadow-md
                                        "
                                    >
                                        <Camera
                                            size={
                                                12
                                            }
                                        />

                                        <input
                                            type="file"
                                            accept="image/*"
                                            className="hidden"
                                            onChange={(
                                                event
                                            ) =>
                                                handleFileChange(
                                                    event,
                                                    "avatar_url"
                                                )
                                            }
                                        />
                                    </label>
                                )}
                        </div>


                        {/* =====================================
                            DISPLAY MODE
                        ====================================== */}

                        {!isEditingBasic ? (
                            <div>

                                <div className="flex items-center justify-center gap-1.5">

                                    <h2 className="text-lg font-extrabold text-navy tracking-tight">
                                        {
                                            userData.full_name
                                        }
                                    </h2>

                                </div>


                                {isGoogleAccount && (
                                    <p className="text-[9px] text-amber-500 font-semibold text-center mt-1">
                                        Tài khoản Google
                                    </p>
                                )}


                                <div className="mt-2 space-y-3 text-left text-[11px] border-t border-sky/10 pt-4">

                                    {/* EMAIL */}

                                    <div className="flex flex-col gap-1">

                                        <span className="text-[10px] font-semibold text-navy/40">
                                            Email
                                        </span>

                                        <div className="flex items-center gap-2 text-navy/80 font-semibold bg-slate-50 p-2 rounded-lg border border-sky/5">

                                            <Mail
                                                size={
                                                    13
                                                }
                                                className="text-teal shrink-0"
                                            />

                                            <span className="truncate flex-1">
                                                {
                                                    userData.email
                                                }
                                            </span>

                                            {userData.email_verified && (
                                                <span className="bg-emerald-50 text-emerald-600 font-bold text-[8px] px-1 py-0.5 rounded border border-emerald-200 shrink-0">
                                                    Đã xác thực
                                                </span>
                                            )}

                                        </div>
                                    </div>


                                    {/* PHONE */}

                                    <div className="flex flex-col gap-1">

                                        <span className="text-[10px] font-semibold text-navy/40">
                                            Số điện thoại
                                        </span>

                                        <div className="flex items-center gap-2 text-navy/80 font-semibold bg-slate-50 p-2 rounded-lg border border-sky/5">

                                            <Phone
                                                size={
                                                    13
                                                }
                                                className="text-teal shrink-0"
                                            />

                                            <span className="flex-1">
                                                {formatPhone(
                                                    userData.phone
                                                )}
                                            </span>

                                            {userData.phone && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setShowFullPhone(
                                                            (
                                                                previous
                                                            ) =>
                                                                !previous
                                                        )
                                                    }
                                                    className="text-teal hover:text-navy p-0.5"
                                                >
                                                    {showFullPhone ? (
                                                        <EyeOff
                                                            size={
                                                                13
                                                            }
                                                        />
                                                    ) : (
                                                        <Eye
                                                            size={
                                                                13
                                                            }
                                                        />
                                                    )}
                                                </button>
                                            )}

                                        </div>
                                    </div>


                                    {/* GENDER / DOB */}

                                    <div className="grid grid-cols-2 gap-3">

                                        <div>
                                            <span className="text-[10px] font-semibold text-navy/40">
                                                Giới tính
                                            </span>

                                            <span className="font-bold text-navy/80 bg-slate-50 border border-sky/5 p-2 rounded-lg block text-center">
                                                {userData.gender ||
                                                    "Chưa cập nhật"}
                                            </span>
                                        </div>


                                        <div>
                                            <span className="text-[10px] font-semibold text-navy/40 block mb-0.5">
                                                Ngày sinh
                                            </span>

                                            <span className="font-bold text-navy/80 bg-slate-50 border border-sky/5 p-2 rounded-lg block text-center">
                                                {userData.date_of_birth ||
                                                    "Chưa cập nhật"}
                                            </span>
                                        </div>

                                    </div>


                                    {/* CREATED */}

                                    <div className="flex items-center gap-1.5 text-navy/50 text-[11px] border-t border-sky/10 pt-3 justify-center">

                                        <Clock
                                            size={
                                                11
                                            }
                                        />

                                        <span>
                                            Tham gia:{" "}
                                            {
                                                userData.created_at
                                            }
                                        </span>

                                    </div>
                                </div>


                                {/* EDIT BUTTON */}

                                <div className="mt-4 pt-1">

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setBasicForm({
                                                ...userData,
                                            });

                                            setIsEditingBasic(
                                                true
                                            );
                                        }}
                                        className="
                                            w-full
                                            bg-teal
                                            hover:bg-navy
                                            text-white
                                            text-[11px]
                                            font-bold
                                            py-2.5
                                            px-4
                                            rounded-lg
                                            flex
                                            items-center
                                            justify-center
                                            transition-all
                                            shadow-xs
                                        "
                                    >
                                        Chỉnh sửa thông tin cá nhân
                                    </button>

                                </div>
                            </div>
                        ) : (

                            /* =====================================
                                EDIT MODE
                            ====================================== */

                            <div className="space-y-3 text-[11px] animate-fadeIn">

                                <div className="border-b border-sky/10 pb-1.5 mb-1">

                                    <h3 className="font-black text-xs text-teal">
                                        Chỉnh sửa thông tin
                                    </h3>

                                    {isGoogleAccount && (
                                        <p className="text-[9px] text-amber-500 font-semibold mt-1">
                                            Tài khoản Google không thể thay đổi tên,
                                            email và ảnh đại diện.
                                        </p>
                                    )}

                                </div>


                                {/* FULL NAME */}

                                <div>

                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">
                                        Họ và tên
                                    </label>

                                    <input
                                        type="text"
                                        value={
                                            basicForm.full_name
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            !isGoogleAccount &&
                                            setBasicForm({
                                                ...basicForm,

                                                full_name:
                                                    event
                                                        .target
                                                        .value,
                                            })
                                        }
                                        disabled={
                                            isGoogleAccount
                                        }
                                        className={`
                                            w-full
                                            bg-slate-50
                                            border
                                            border-sky/20
                                            rounded-lg
                                            p-2
                                            text-navy
                                            font-semibold
                                            focus:outline-none
                                            focus:border-teal

                                            ${
                                                isGoogleAccount
                                                    ? "opacity-50 cursor-not-allowed"
                                                    : ""
                                            }
                                        `}
                                    />

                                </div>


                                {/* EMAIL */}

                                <div>

                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">
                                        Email liên hệ
                                    </label>

                                    <input
                                        type="email"
                                        value={
                                            basicForm.email
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            !isGoogleAccount &&
                                            setBasicForm({
                                                ...basicForm,

                                                email:
                                                    event
                                                        .target
                                                        .value,
                                            })
                                        }
                                        disabled={
                                            isGoogleAccount
                                        }
                                        className={`
                                            w-full
                                            bg-slate-50
                                            border
                                            border-sky/20
                                            rounded-lg
                                            p-2
                                            text-navy
                                            font-semibold
                                            focus:outline-none
                                            focus:border-teal

                                            ${
                                                isGoogleAccount
                                                    ? "opacity-50 cursor-not-allowed"
                                                    : ""
                                            }
                                        `}
                                    />

                                </div>


                                {/* PHONE */}

                                <div>

                                    <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">
                                        Số điện thoại
                                    </label>

                                    <input
                                        type="text"
                                        value={
                                            basicForm.phone
                                        }
                                        onChange={(
                                            event
                                        ) =>
                                            setBasicForm({
                                                ...basicForm,

                                                phone:
                                                    event
                                                        .target
                                                        .value,
                                            })
                                        }
                                        className="
                                            w-full
                                            bg-slate-50
                                            border
                                            border-sky/20
                                            rounded-lg
                                            p-2
                                            text-navy
                                            font-semibold
                                            focus:outline-none
                                            focus:border-teal
                                        "
                                    />

                                </div>


                                {/* GENDER + DOB */}

                                <div className="grid grid-cols-2 gap-2">

                                    <div>

                                        <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">
                                            Giới tính
                                        </label>

                                        <select
                                            value={
                                                basicForm.gender
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setBasicForm({
                                                    ...basicForm,

                                                    gender:
                                                        event
                                                            .target
                                                            .value,
                                                })
                                            }
                                            className="
                                                w-full
                                                bg-slate-50
                                                border
                                                border-sky/20
                                                rounded-lg
                                                p-2
                                                text-navy
                                                font-semibold
                                                focus:outline-none
                                                cursor-pointer
                                            "
                                        >
                                            <option value="">
                                                -- Chọn --
                                            </option>

                                            <option value="Nam">
                                                Nam
                                            </option>

                                            <option value="Nữ">
                                                Nữ
                                            </option>

                                            <option value="Khác">
                                                Khác
                                            </option>
                                        </select>

                                    </div>


                                    <div>

                                        <label className="text-[9px] font-bold text-teal uppercase block mb-0.5">
                                            Ngày sinh
                                        </label>

                                        <input
                                            type="date"
                                            value={
                                                basicForm.date_of_birth
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setBasicForm({
                                                    ...basicForm,

                                                    date_of_birth:
                                                        event
                                                            .target
                                                            .value,
                                                })
                                            }
                                            className="
                                                w-full
                                                bg-slate-50
                                                border
                                                border-sky/20
                                                rounded-lg
                                                p-2
                                                text-navy
                                                font-semibold
                                                focus:outline-none
                                                cursor-pointer
                                            "
                                        />

                                    </div>

                                </div>


                                {/* BUTTONS */}

                                <div className="flex gap-2 pt-2 border-t border-sky/10">

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setIsEditingBasic(
                                                false
                                            )
                                        }
                                        disabled={
                                            loading
                                        }
                                        className="
                                            flex-1
                                            border
                                            border-teal/20
                                            text-teal
                                            hover:bg-slate-50
                                            font-bold
                                            py-2
                                            rounded-lg
                                            transition-colors
                                        "
                                    >
                                        Hủy
                                    </button>


                                    <button
                                        type="button"
                                        onClick={
                                            handleSaveBasicInfo
                                        }
                                        disabled={
                                            loading
                                        }
                                        className="
                                            flex-1
                                            bg-navy
                                            hover:bg-teal
                                            text-white
                                            font-bold
                                            py-2
                                            rounded-lg
                                            transition-colors
                                            flex
                                            items-center
                                            justify-center
                                            gap-1
                                        "
                                    >
                                        {loading ? (
                                            "Đang lưu..."
                                        ) : (
                                            <>
                                                <Check
                                                    size={
                                                        12
                                                    }
                                                />

                                                Lưu lại
                                            </>
                                        )}
                                    </button>

                                </div>
                            </div>
                        )}
                    </div>


                    {/* =========================================
                        RIGHT CONTENT
                    ========================================= */}

                    <div className="mt-10 lg:col-span-8 space-y-2">

                        {/* =====================================
                            TAB NAVIGATION
                        ====================================== */}

                        <div className="flex border-b border-sky/15 gap-1 overflow-x-auto bg-white p-1 rounded-lg border shadow-2xs">

                            <TabButton
                                active={
                                    activeTab ===
                                    "account"
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "account"
                                    )
                                }
                            >
                                Trạng thái tài khoản
                            </TabButton>


                            <TabButton
                                active={
                                    activeTab ===
                                    "stats"
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "stats"
                                    )
                                }
                            >
                                Thống kê hoạt động
                            </TabButton>


                            <TabButton
                                active={
                                    activeTab ===
                                    "violations"
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "violations"
                                    )
                                }
                            >
                                Vi phạm & Cảnh báo
                            </TabButton>


                            <TabButton
                                active={
                                    activeTab ===
                                    "wallet"
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "wallet"
                                    )
                                }
                            >
                                Ví OceanPay
                            </TabButton>


                            <TabButton
                                active={
                                    activeTab ===
                                    "refund"
                                }
                                onClick={() =>
                                    setActiveTab(
                                        "refund"
                                    )
                                }
                            >
                                Tài khoản hoàn tiền
                            </TabButton>

                        </div>


                        {/* =====================================
                            ACCOUNT
                        ====================================== */}

                        {activeTab ===
                            "account" && (
                            <div
                                className="
                                    bg-white
                                    border
                                    border-sky/15
                                    rounded-xl
                                    p-5
                                    shadow-xs
                                    grid
                                    grid-cols-1
                                    md:grid-cols-2
                                    gap-3
                                    animate-fadeIn
                                    text-[11px]
                                "
                            >

                                {/* STATUS */}

                                <div
                                    className="
                                        p-3
                                        bg-slate-50/70
                                        rounded-lg
                                        flex
                                        justify-between
                                        items-center
                                        border
                                        border-sky/5
                                    "
                                >
                                    <div>

                                        <span className="text-[10px] font-semibold text-teal tracking-wider">
                                            Trạng thái hệ thống
                                        </span>

                                        <p className="text-[10px] font-bold mt-0.5 text-navy flex items-center gap-1">

                                            <span
                                                className={`
                                                    w-1.5
                                                    h-1.5
                                                    rounded-full

                                                    ${
                                                        userData.status ===
                                                        "HOẠT ĐỘNG"
                                                            ? "bg-emerald-500 animate-pulse"
                                                            : "bg-red-500"
                                                    }
                                                `}
                                            />

                                            {
                                                userData.status
                                            }

                                        </p>
                                    </div>
                                </div>


                                {/* LAST LOGIN */}

                                <div
                                    className="
                                        p-3
                                        bg-slate-50/70
                                        rounded-lg
                                        border
                                        border-sky/5
                                    "
                                >
                                    <span className="text-[10px] font-semibold text-teal tracking-wider">
                                        Đăng nhập gần nhất
                                    </span>

                                    <p className="text-xs font-bold mt-0.5 text-navy/80">
                                        {
                                            userData.last_login_at
                                        }
                                    </p>
                                </div>


                                {/* EMAIL VERIFIED */}

                                <div
                                    className="
                                        p-3
                                        bg-slate-50/70
                                        rounded-lg
                                        flex
                                        justify-between
                                        items-center
                                        border
                                        border-sky/5
                                    "
                                >
                                    <div>

                                        <span className="text-[10px] font-semibold text-teal tracking-wider">
                                            Xác thực Email
                                        </span>

                                        <p className="text-xs font-semibold mt-0.5 text-navy/60 truncate max-w-[170px]">
                                            {
                                                userData.email
                                            }
                                        </p>

                                    </div>

                                    <ShieldCheck
                                        className={
                                            userData.email_verified
                                                ? "text-emerald-500"
                                                : "text-navy/20"
                                        }
                                        size={
                                            18
                                        }
                                    />

                                </div>


                                {/* PHONE VERIFIED */}

                                <div
                                    className="
                                        p-3
                                        bg-slate-50/70
                                        rounded-lg
                                        flex
                                        justify-between
                                        items-center
                                        border
                                        border-sky/5
                                    "
                                >
                                    <div>

                                        <span className="text-[10px] font-semibold text-teal tracking-wider">
                                            Xác thực số điện thoại
                                        </span>

                                        <p className="text-xs font-semibold mt-0.5 text-navy/60">
                                            {
                                                userData.phone
                                            }
                                        </p>

                                    </div>

                                    <ShieldCheck
                                        className={
                                            userData.phone_verified
                                                ? "text-emerald-500"
                                                : "text-navy/20"
                                        }
                                        size={
                                            18
                                        }
                                    />

                                </div>

                            </div>
                        )}


                        {/* =====================================
                            STATS
                        ====================================== */}

                        {activeTab ===
                            "stats" && (
                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 animate-fadeIn text-[11px]">

                                <StatCard
                                    title="Tổng dịch vụ đã đặt"
                                    value={`${userData.stats.total_bookings} đơn đặt`}
                                />

                                <StatCard
                                    title="Tổng chi tiêu"
                                    value={
                                        userData
                                            .stats
                                            .total_spending
                                    }
                                />

                                <StatCard
                                    title="Số đánh giá"
                                    value={`${userData.stats.total_reviews} phản hồi`}
                                />

                                <StatCard
                                    title="Dịch vụ yêu thích"
                                    value={`${userData.stats.total_favorites} mục lưu`}
                                    valueClassName="text-red-500"
                                />

                                <StatCard
                                    title="Điểm uy tín"
                                    value={`${userData.stats.reputation_score} / 100`}
                                    valueClassName="text-emerald-600"
                                />

                                <StatCard
                                    title="Tỉ lệ hủy"
                                    value={
                                        userData
                                            .stats
                                            .cancellation_rate
                                    }
                                    valueClassName="text-red-600"
                                />

                            </div>
                        )}


                        {/* =====================================
                            VIOLATIONS
                        ====================================== */}

                        {activeTab ===
                            "violations" && (
                            <div className="space-y-3 animate-fadeIn text-[11px]">

                                <div className="flex justify-between items-center border-b border-sky/10 pb-1.5">

                                    <h4 className="text-xs mt-1 font-bold text-teal">
                                        Lịch sử vi phạm
                                    </h4>

                                </div>


                                <div className="space-y-2.5">

                                    {userData
                                        .violations
                                        .length ===
                                    0 ? (
                                        <div
                                            className="
                                                bg-white
                                                border
                                                border-sky/15
                                                rounded-xl
                                                p-6
                                                text-center
                                                text-navy/40
                                                font-medium
                                            "
                                        >
                                            Chưa ghi nhận vi phạm nào từ hệ thống.
                                        </div>
                                    ) : (
                                        userData.violations.map(
                                            (
                                                violation
                                            ) => (
                                                <div
                                                    key={
                                                        violation.id
                                                    }
                                                    className={`
                                                        p-3.5
                                                        rounded-xl
                                                        border
                                                        flex
                                                        flex-col
                                                        justify-between
                                                        gap-2
                                                        transition-all

                                                        ${
                                                            violation.is_active
                                                                ? "bg-red-50/30 border-red-200"
                                                                : "bg-white border-sky/10"
                                                        }
                                                    `}
                                                >

                                                    <div className="space-y-1">

                                                        <div className="flex items-center gap-2 flex-wrap">

                                                            <span
                                                                className={`
                                                                    text-[9px]
                                                                    font-bold
                                                                    uppercase
                                                                    px-1.5
                                                                    py-1
                                                                    rounded

                                                                    ${
                                                                        violation.severity ===
                                                                        "Nghiêm trọng"
                                                                            ? "bg-red-600 text-white"
                                                                            : violation.severity ===
                                                                                "Vừa"
                                                                              ? "bg-amber-500 text-white"
                                                                              : "bg-teal text-white"
                                                                    }
                                                                `}
                                                            >
                                                                Mức độ:{" "}
                                                                {
                                                                    violation.severity
                                                                }
                                                            </span>


                                                            <span
                                                                className={`
                                                                    text-[9px]
                                                                    font-bold

                                                                    ${
                                                                        violation.is_active
                                                                            ? "text-red-600"
                                                                            : "text-teal/60"
                                                                    }
                                                                `}
                                                            >
                                                                {violation.is_active
                                                                    ? "• Còn hiệu lực"
                                                                    : "✓ Hết hiệu lực"}
                                                            </span>

                                                        </div>


                                                        <p className="text-navy font-bold leading-normal text-xs">
                                                            {
                                                                violation.reason
                                                            }
                                                        </p>


                                                        <div
                                                            className="
                                                                text-[10px]
                                                                text-teal/80
                                                                flex
                                                                gap-x-4
                                                                gap-y-0.5
                                                                flex-wrap
                                                                font-medium
                                                                border-t
                                                                border-sky/5
                                                                pt-1.5
                                                                mt-1
                                                            "
                                                        >

                                                            <span>
                                                                Hình thức áp dụng:{" "}

                                                                <strong className="text-navy/70">
                                                                    {
                                                                        violation.action
                                                                    }
                                                                </strong>
                                                            </span>


                                                            <span>
                                                                Hết hạn:{" "}

                                                                <strong className="text-navy/70">
                                                                    {
                                                                        violation.unlock_at
                                                                    }
                                                                </strong>
                                                            </span>

                                                        </div>

                                                    </div>
                                                </div>
                                            )
                                        )
                                    )}

                                </div>
                            </div>
                        )}


                        {/* =====================================
                            OCEANPAY
                        ====================================== */}

                        {activeTab ===
                            "wallet" && (
                            <OceanPayWalletPanel
                                userData={
                                    userData
                                }
                            />
                        )}


                        {/* =====================================
                            REFUND
                        ====================================== */}

                        {activeTab ===
                            "refund" && (
                            <div className="bg-white border border-sky/15 rounded-xl p-5 shadow-xs animate-fadeIn">

                                <div className="border-b border-sky/10 pb-3">

                                    <h3 className="text-sm font-black text-navy">
                                        Tài khoản nhận hoàn tiền
                                    </h3>

                                    <p className="text-[11px] text-navy/50 mt-1 leading-relaxed">
                                        Tài khoản này sẽ được Ocean sử dụng
                                        khi hoàn tiền cho các đơn đã thanh
                                        toán trực tuyến.
                                    </p>

                                </div>


                                <div className="mt-4 space-y-3 text-[11px]">

                                    {/* BANK */}

                                    <div>

                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Ngân hàng
                                        </label>

                                        <input
                                            type="text"
                                            value={
                                                refundForm.bankCode
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setRefundForm({
                                                    ...refundForm,

                                                    bankCode:
                                                        event
                                                            .target
                                                            .value,
                                                })
                                            }
                                            placeholder="Ví dụ: BIDV"
                                            className="
                                                w-full
                                                bg-slate-50
                                                border
                                                border-sky/20
                                                rounded-lg
                                                p-2.5
                                                text-navy
                                                font-semibold
                                                focus:outline-none
                                                focus:border-teal
                                            "
                                        />

                                    </div>


                                    {/* ACCOUNT NUMBER */}

                                    <div>

                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Số tài khoản
                                        </label>

                                        <input
                                            type="text"
                                            value={
                                                refundForm.accountNumber
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setRefundForm({
                                                    ...refundForm,

                                                    accountNumber:
                                                        event
                                                            .target
                                                            .value,
                                                })
                                            }
                                            placeholder="Nhập số tài khoản"
                                            className="
                                                w-full
                                                bg-slate-50
                                                border
                                                border-sky/20
                                                rounded-lg
                                                p-2.5
                                                text-navy
                                                font-semibold
                                                focus:outline-none
                                                focus:border-teal
                                            "
                                        />

                                    </div>


                                    {/* ACCOUNT NAME */}

                                    <div>

                                        <label className="text-[9px] font-bold text-teal uppercase block mb-1">
                                            Tên chủ tài khoản
                                        </label>

                                        <input
                                            type="text"
                                            value={
                                                refundForm.accountName
                                            }
                                            onChange={(
                                                event
                                            ) =>
                                                setRefundForm({
                                                    ...refundForm,

                                                    accountName:
                                                        event
                                                            .target
                                                            .value
                                                            .toUpperCase(),
                                                })
                                            }
                                            placeholder="NGUYEN VAN A"
                                            className="
                                                w-full
                                                bg-slate-50
                                                border
                                                border-sky/20
                                                rounded-lg
                                                p-2.5
                                                text-navy
                                                font-semibold
                                                uppercase
                                                focus:outline-none
                                                focus:border-teal
                                            "
                                        />

                                    </div>


                                    <div className="flex justify-end pt-2">

                                        <button
                                            type="button"
                                            onClick={
                                                handleSaveRefundAccount
                                            }
                                            className="
                                                bg-navy
                                                hover:bg-teal
                                                text-white
                                                text-[11px]
                                                font-bold
                                                px-5
                                                py-2.5
                                                rounded-lg
                                                transition-colors
                                            "
                                        >
                                            Lưu tài khoản
                                        </button>

                                    </div>

                                </div>
                            </div>
                        )}

                    </div>
                </div>
            </div>
        </div>
    );
}


/* =========================================================
   TAB BUTTON
========================================================= */

function TabButton({
    active,
    onClick,
    children,
}) {
    return (
        <button
            type="button"
            onClick={
                onClick
            }
            className={`
                py-2
                px-3.5
                font-bold
                text-xs
                transition-all
                rounded-md
                whitespace-nowrap

                ${
                    active
                        ? "bg-navy text-white shadow-xs"
                        : "text-teal hover:bg-sky/5"
                }
            `}
        >
            {children}
        </button>
    );
}


/* =========================================================
   STAT CARD
========================================================= */

function StatCard({
    title,
    value,
    valueClassName = "text-navy",
}) {
    return (
        <div
            className="
                bg-white
                border
                border-sky/10
                p-3.5
                rounded-xl
                shadow-2xs
            "
        >
            <div className="flex justify-between items-start text-teal">

                <span className="text-[11px] font-bold">
                    {title}
                </span>

            </div>

            <p
                className={`
                    text-sm
                    font-bold
                    mt-0.5
                    ${valueClassName}
                `}
            >
                {value}
            </p>
        </div>
    );
}