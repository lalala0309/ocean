import {
    BadgeCheck,
    Check,
    ChevronLeft,
    ChevronRight,
    CreditCard,
    KeyRound,
    Loader2,
    Mail,
    ShieldCheck,
    Upload,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

import OceanPayModal from "./OceanPayModal";

import {
    completeOceanPayActivation,
    getOceanPayErrorMessage,
    sendOceanPayOtp,
    verifyOceanPayOtp,
} from "../../../api/OceanPayApi";

const STEPS = [
    {
        id: 1,
        label: "Email",
        icon: Mail,
    },
    {
        id: 2,
        label: "Thông tin",
        icon: CreditCard,
    },
    {
        id: 3,
        label: "Mã PIN",
        icon: KeyRound,
    },
];

export default function OceanPayActivationModal({
    open,
    onClose,
    userData,
    token,
    onActivated,
}) {
    const [
        step,
        setStep,
    ] = useState(1);

    const [
        otp,
        setOtp,
    ] = useState("");

    const [
        otpSent,
        setOtpSent,
    ] = useState(false);

    const [
        emailVerified,
        setEmailVerified,
    ] = useState(false);

    const [
        fullName,
        setFullName,
    ] = useState("");

    const [
        dateOfBirth,
        setDateOfBirth,
    ] = useState("");

    const [
        identificationNumber,
        setIdentificationNumber,
    ] = useState("");

    const [
        frontImage,
        setFrontImage,
    ] = useState(null);

    const [
        backImage,
        setBackImage,
    ] = useState(null);

    const [
        pin,
        setPin,
    ] = useState("");

    const [
        confirmPin,
        setConfirmPin,
    ] = useState("");

    const [
        loading,
        setLoading,
    ] = useState(false);

    const [
        error,
        setError,
    ] = useState("");

    const [
        successMessage,
        setSuccessMessage,
    ] = useState("");

    const email =
        userData?.email ||
        "";

    useEffect(() => {
        if (!open) {
            return;
        }

        setStep(1);

        setOtp("");
        setOtpSent(false);
        setEmailVerified(false);

        setFullName(
            userData?.fullName ||
            userData?.full_name ||
            ""
        );

        setDateOfBirth(
            userData?.dateOfBirth ||
            userData?.date_of_birth ||
            ""
        );

        setIdentificationNumber("");

        setFrontImage(null);
        setBackImage(null);

        setPin("");
        setConfirmPin("");

        setLoading(false);
        setError("");
        setSuccessMessage("");
    }, [
        open,
        userData,
    ]);

    const handleSendOtp =
        async () => {
            try {
                setLoading(true);
                setError("");
                setSuccessMessage("");

                await sendOceanPayOtp(
                    token
                );

                setOtpSent(true);

                setSuccessMessage(
                    "Mã OTP đã được gửi đến email của bạn."
                );
            } catch (err) {
                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể gửi mã OTP."
                    )
                );
            } finally {
                setLoading(false);
            }
        };

    const handleVerifyOtp =
        async () => {
            if (
                !/^\d{6}$/.test(
                    otp
                )
            ) {
                setError(
                    "Mã OTP phải gồm đúng 6 chữ số."
                );

                return;
            }

            try {
                setLoading(true);

                setError("");
                setSuccessMessage("");

                await verifyOceanPayOtp(
                    otp,
                    token
                );

                setEmailVerified(true);

                setSuccessMessage(
                    "Xác minh email thành công."
                );
            } catch (err) {
                setEmailVerified(false);

                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Mã OTP không đúng hoặc đã hết hạn."
                    )
                );
            } finally {
                setLoading(false);
            }
        };

    const validateInformation =
        () => {
            if (
                !fullName.trim()
            ) {
                setError(
                    "Vui lòng nhập họ và tên."
                );

                return false;
            }

            if (!dateOfBirth) {
                setError(
                    "Vui lòng chọn ngày sinh."
                );

                return false;
            }

            if (
                !/^\d{12}$/.test(
                    identificationNumber
                )
            ) {
                setError(
                    "Số CCCD phải gồm đúng 12 chữ số."
                );

                return false;
            }

            if (
                !frontImage
            ) {
                setError(
                    "Vui lòng chọn ảnh CCCD mặt trước."
                );

                return false;
            }

            if (
                !backImage
            ) {
                setError(
                    "Vui lòng chọn ảnh CCCD mặt sau."
                );

                return false;
            }

            return true;
        };

    const validatePin =
        () => {
            if (
                !/^\d{6}$/.test(
                    pin
                )
            ) {
                setError(
                    "Mã PIN phải gồm đúng 6 chữ số."
                );

                return false;
            }

            if (
                pin !==
                confirmPin
            ) {
                setError(
                    "Mã PIN xác nhận không khớp."
                );

                return false;
            }

            return true;
        };

    const handleNext =
        () => {
            setError("");
            setSuccessMessage("");

            if (
                step === 1
            ) {
                if (
                    !emailVerified
                ) {
                    setError(
                        "Vui lòng xác minh email trước."
                    );

                    return;
                }

                setStep(2);

                return;
            }

            if (
                step === 2
            ) {
                if (
                    !validateInformation()
                ) {
                    return;
                }

                setStep(3);
            }
        };

    const handleComplete =
        async () => {
            setError("");
            setSuccessMessage("");

            if (
                !validatePin()
            ) {
                return;
            }

            try {
                setLoading(true);

                const result =
                    await completeOceanPayActivation(
                        {
                            fullName:
                                fullName.trim(),

                            identificationNumber:
                                identificationNumber.trim(),

                            dateOfBirth,

                            pin,

                            confirmPin,

                            cccdFront:
                                frontImage,

                            cccdBack:
                                backImage,

                            token,
                        }
                    );

                onActivated?.(
                    result
                );
            } catch (err) {
                setError(
                    getOceanPayErrorMessage(
                        err,
                        "Không thể kích hoạt OceanPay."
                    )
                );
            } finally {
                setLoading(false);
            }
        };

    return (
        <OceanPayModal
            open={open}
            onClose={
                loading
                    ? undefined
                    : onClose
            }
            maxWidth="max-w-2xl"
            title="Kích hoạt OceanPay"
            subtitle="Xác minh thông tin và tạo mã PIN để sử dụng đầy đủ các chức năng của ví."
        >
            <div
                className="
                    border-b
                    border-[#CBD9E6]/40
                    bg-[#F8FAFC]
                    px-5
                    py-4
                    sm:px-6
                "
            >
                <div className="relative grid grid-cols-3 gap-2">
                    <div
                        className="
                            absolute
                            left-[16%]
                            right-[16%]
                            top-4
                            h-px
                            bg-[#CBD9E6]
                        "
                    />

                    {STEPS.map(
                        (
                            item
                        ) => {
                            const Icon =
                                item.icon;

                            const active =
                                step ===
                                item.id;

                            const done =
                                step >
                                item.id;

                            return (
                                <div
                                    key={
                                        item.id
                                    }
                                    className="
                                        relative
                                        z-10
                                        flex
                                        flex-col
                                        items-center
                                    "
                                >
                                    <div
                                        className={`
                                            flex
                                            h-8
                                            w-8
                                            items-center
                                            justify-center
                                            rounded-full
                                            border
                                            transition-all
                                            ${
                                                active
                                                    ? "border-[#2F416D] bg-[#2F416D] text-white shadow-sm"
                                                    : done
                                                      ? "border-[#587C8D] bg-[#587C8D] text-white"
                                                      : "border-[#CBD9E6] bg-white text-[#587C8D]/45"
                                            }
                                        `}
                                    >
                                        {done ? (
                                            <Check
                                                size={
                                                    13
                                                }
                                            />
                                        ) : (
                                            <Icon
                                                size={
                                                    13
                                                }
                                            />
                                        )}
                                    </div>

                                    <span
                                        className={`
                                            mt-1.5
                                            text-[8px]
                                            font-bold
                                            ${
                                                active
                                                    ? "text-[#2F416D]"
                                                    : done
                                                      ? "text-[#587C8D]"
                                                      : "text-[#587C8D]/40"
                                            }
                                        `}
                                    >
                                        {
                                            item.label
                                        }
                                    </span>
                                </div>
                            );
                        }
                    )}
                </div>
            </div>

            <div className="p-5 sm:p-6">
                {error && (
                    <MessageBox
                        error
                    >
                        {error}
                    </MessageBox>
                )}

                {successMessage && (
                    <MessageBox>
                        {
                            successMessage
                        }
                    </MessageBox>
                )}

                {step === 1 && (
                    <div className="mx-auto max-w-lg">
                        <StepIntro
                            icon={
                                Mail
                            }
                            title="Xác minh email"
                            description="OceanPay sẽ gửi mã OTP đến email của tài khoản đang đăng nhập."
                        />

                        <FormLabel>
                            Email
                        </FormLabel>

                        <div
                            className="
                                mt-2
                                flex
                                h-11
                                items-center
                                gap-2.5
                                rounded-xl
                                border
                                border-[#CBD9E6]/70
                                bg-[#F8FAFC]
                                px-4
                            "
                        >
                            <Mail
                                size={
                                    14
                                }
                                className="text-[#587C8D]"
                            />

                            <span className="truncate text-[10px] font-semibold text-[#2F416D]">
                                {email ||
                                    "Email tài khoản"}
                            </span>
                        </div>

                        {!otpSent ? (
                            <button
                                type="button"
                                onClick={
                                    handleSendOtp
                                }
                                disabled={
                                    loading
                                }
                                className={
                                    primaryButtonClass
                                }
                            >
                                {loading && (
                                    <Loader2
                                        size={
                                            13
                                        }
                                        className="animate-spin"
                                    />
                                )}

                                Gửi mã OTP
                            </button>
                        ) : (
                            <>
                                <div className="mt-4">
                                    <div className="flex items-center justify-between gap-3">
                                        <FormLabel>
                                            Mã OTP
                                        </FormLabel>

                                        <button
                                            type="button"
                                            disabled={
                                                loading
                                            }
                                            onClick={
                                                handleSendOtp
                                            }
                                            className="
                                                text-[8px]
                                                font-bold
                                                text-[#587C8D]
                                                hover:text-[#2F416D]
                                            "
                                        >
                                            Gửi lại
                                        </button>
                                    </div>

                                    <input
                                        value={
                                            otp
                                        }
                                        maxLength={
                                            6
                                        }
                                        inputMode="numeric"
                                        onChange={(
                                            event
                                        ) =>
                                            setOtp(
                                                event.target.value.replace(
                                                    /\D/g,
                                                    ""
                                                )
                                            )
                                        }
                                        placeholder="Nhập 6 số OTP"
                                        className={
                                            inputClass
                                        }
                                    />
                                </div>

                                {!emailVerified ? (
                                    <button
                                        type="button"
                                        onClick={
                                            handleVerifyOtp
                                        }
                                        disabled={
                                            loading ||
                                            otp.length !==
                                                6
                                        }
                                        className={
                                            primaryButtonClass
                                        }
                                    >
                                        {loading && (
                                            <Loader2
                                                size={
                                                    13
                                                }
                                                className="animate-spin"
                                            />
                                        )}

                                        Xác minh
                                    </button>
                                ) : (
                                    <div
                                        className="
                                            mt-4
                                            flex
                                            items-center
                                            gap-2
                                            rounded-xl
                                            border
                                            border-[#587C8D]/20
                                            bg-[#587C8D]/10
                                            px-4
                                            py-3
                                            text-[9px]
                                            font-bold
                                            text-[#587C8D]
                                        "
                                    >
                                        <BadgeCheck
                                            size={
                                                15
                                            }
                                        />

                                        Email đã được xác minh
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                )}

                {step === 2 && (
                    <div className="mx-auto max-w-xl">
                        <StepIntro
                            icon={
                                CreditCard
                            }
                            title="Thông tin xác minh"
                            description="Thông tin này được sử dụng để xác định chủ ví OceanPay."
                        />

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <FormLabel>
                                    Họ và tên
                                </FormLabel>

                                <input
                                    value={
                                        fullName
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setFullName(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    placeholder="Nguyễn Văn A"
                                    className={
                                        inputClass
                                    }
                                />
                            </div>

                            <div>
                                <FormLabel>
                                    Ngày sinh
                                </FormLabel>

                                <input
                                    type="date"
                                    value={
                                        dateOfBirth
                                    }
                                    onChange={(
                                        event
                                    ) =>
                                        setDateOfBirth(
                                            event
                                                .target
                                                .value
                                        )
                                    }
                                    className={
                                        inputClass
                                    }
                                />
                            </div>
                        </div>

                        <div className="mt-4">
                            <FormLabel>
                                Số CCCD
                            </FormLabel>

                            <input
                                value={
                                    identificationNumber
                                }
                                maxLength={
                                    12
                                }
                                inputMode="numeric"
                                onChange={(
                                    event
                                ) =>
                                    setIdentificationNumber(
                                        event.target.value.replace(
                                            /\D/g,
                                            ""
                                        )
                                    )
                                }
                                placeholder="Nhập 12 số CCCD"
                                className={
                                    inputClass
                                }
                            />
                        </div>

                        <div className="mt-4 grid gap-3 sm:grid-cols-2">
                            <UploadCard
                                title="CCCD mặt trước"
                                file={
                                    frontImage
                                }
                                onChange={
                                    setFrontImage
                                }
                            />

                            <UploadCard
                                title="CCCD mặt sau"
                                file={
                                    backImage
                                }
                                onChange={
                                    setBackImage
                                }
                            />
                        </div>

                        <div
                            className="
                                mt-4
                                flex
                                gap-3
                                rounded-xl
                                border
                                border-[#CBD9E6]/45
                                bg-[#F5EFEB]/35
                                p-4
                            "
                        >
                            <ShieldCheck
                                size={
                                    15
                                }
                                className="
                                    mt-0.5
                                    shrink-0
                                    text-[#587C8D]
                                "
                            />

                            <p className="text-[8.5px] leading-5 text-[#587C8D]/75">
                                Phiên bản hiện tại lưu
                                thông tin và ảnh CCCD
                                phục vụ hồ sơ xác minh.
                                Chưa thực hiện OCR hoặc
                                nhận diện khuôn mặt tự động.
                            </p>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="mx-auto max-w-lg">
                        <StepIntro
                            icon={
                                KeyRound
                            }
                            title="Tạo mã PIN"
                            description="Mã PIN gồm 6 chữ số dùng để bảo vệ các thao tác quan trọng của OceanPay."
                        />

                        <FormLabel>
                            Mã PIN
                        </FormLabel>

                        <input
                            type="password"
                            value={
                                pin
                            }
                            maxLength={
                                6
                            }
                            inputMode="numeric"
                            onChange={(
                                event
                            ) =>
                                setPin(
                                    event.target.value.replace(
                                        /\D/g,
                                        ""
                                    )
                                )
                            }
                            placeholder="••••••"
                            className={`${inputClass} text-center text-[16px] tracking-[0.35em]`}
                        />

                        <div className="mt-4">
                            <FormLabel>
                                Xác nhận mã PIN
                            </FormLabel>

                            <input
                                type="password"
                                value={
                                    confirmPin
                                }
                                maxLength={
                                    6
                                }
                                inputMode="numeric"
                                onChange={(
                                    event
                                ) =>
                                    setConfirmPin(
                                        event.target.value.replace(
                                            /\D/g,
                                            ""
                                        )
                                    )
                                }
                                placeholder="••••••"
                                className={`${inputClass} text-center text-[16px] tracking-[0.35em]`}
                            />
                        </div>

                        <div
                            className="
                                mt-5
                                overflow-hidden
                                rounded-xl
                                border
                                border-[#CBD9E6]/50
                                bg-[#F8FAFC]
                            "
                        >
                            <SummaryRow
                                label="Họ và tên"
                                value={
                                    fullName
                                }
                            />

                            <SummaryRow
                                label="Ngày sinh"
                                value={
                                    dateOfBirth
                                }
                            />

                            <SummaryRow
                                label="Số CCCD"
                                value={
                                    identificationNumber
                                }
                            />
                        </div>
                    </div>
                )}

                <div
                    className="
                        mt-6
                        flex
                        items-center
                        justify-between
                        gap-3
                        border-t
                        border-[#CBD9E6]/40
                        pt-5
                    "
                >
                    <button
                        type="button"
                        disabled={
                            loading
                        }
                        onClick={() => {
                            setError("");
                            setSuccessMessage("");

                            if (
                                step ===
                                1
                            ) {
                                onClose?.();

                                return;
                            }

                            setStep(
                                (
                                    current
                                ) =>
                                    current -
                                    1
                            );
                        }}
                        className={
                            secondaryButtonClass
                        }
                    >
                        <ChevronLeft
                            size={
                                13
                            }
                        />

                        {step ===
                        1
                            ? "Đóng"
                            : "Quay lại"}
                    </button>

                    {step <
                    3 ? (
                        <button
                            type="button"
                            disabled={
                                loading ||
                                (step ===
                                    1 &&
                                    !emailVerified)
                            }
                            onClick={
                                handleNext
                            }
                            className={
                                primarySmallButtonClass
                            }
                        >
                            Tiếp tục

                            <ChevronRight
                                size={
                                    13
                                }
                            />
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={
                                loading
                            }
                            onClick={
                                handleComplete
                            }
                            className={
                                primarySmallButtonClass
                            }
                        >
                            {loading ? (
                                <Loader2
                                    size={
                                        13
                                    }
                                    className="animate-spin"
                                />
                            ) : (
                                <Check
                                    size={
                                        13
                                    }
                                />
                            )}

                            Kích hoạt ví
                        </button>
                    )}
                </div>
            </div>
        </OceanPayModal>
    );
}

function StepIntro({
    icon: Icon,
    title,
    description,
}) {
    return (
        <div className="mb-5">
            <div
                className="
                    flex
                    h-10
                    w-10
                    items-center
                    justify-center
                    rounded-xl
                    bg-[#F5EFEB]
                    text-[#587C8D]
                "
            >
                <Icon
                    size={
                        17
                    }
                />
            </div>

            <h3 className="mt-3 text-[12px] font-extrabold text-[#2F416D]">
                {title}
            </h3>

            <p className="mt-1 text-[8.5px] leading-5 text-[#587C8D]/65">
                {
                    description
                }
            </p>
        </div>
    );
}

function FormLabel({
    children,
}) {
    return (
        <label className="text-[8.5px] font-bold text-[#2F416D]/75">
            {
                children
            }
        </label>
    );
}

function UploadCard({
    title,
    file,
    onChange,
}) {
    return (
        <label
            className="
                group
                flex
                cursor-pointer
                flex-col
                items-center
                justify-center
                rounded-xl
                border
                border-dashed
                border-[#CBD9E6]
                bg-[#F8FAFC]
                px-4
                py-6
                text-center
                transition
                hover:border-[#587C8D]/55
                hover:bg-[#F5EFEB]/35
            "
        >
            <div
                className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    bg-white
                    text-[#587C8D]
                    shadow-sm
                "
            >
                <Upload
                    size={
                        15
                    }
                />
            </div>

            <p className="mt-2.5 text-[9px] font-extrabold text-[#2F416D]">
                {title}
            </p>

            <p className="mt-1 max-w-full truncate text-[7.5px] text-[#587C8D]/55">
                {file
                    ? file.name
                    : "Nhấn để chọn ảnh"}
            </p>

            <input
                type="file"
                accept="image/*"
                hidden
                onChange={(
                    event
                ) =>
                    onChange(
                        event
                            .target
                            .files?.[0] ||
                            null
                    )
                }
            />
        </label>
    );
}

function SummaryRow({
    label,
    value,
}) {
    return (
        <div className="flex items-center justify-between gap-5 border-b border-[#CBD9E6]/35 px-4 py-3 last:border-b-0">
            <span className="text-[8px] text-[#587C8D]/60">
                {label}
            </span>

            <span className="max-w-[65%] break-words text-right text-[8.5px] font-bold text-[#2F416D]">
                {value ||
                    "--"}
            </span>
        </div>
    );
}

function MessageBox({
    error = false,
    children,
}) {
    return (
        <div
            className={`
                mb-4
                rounded-xl
                border
                px-4
                py-3
                text-[8.5px]
                font-semibold
                ${
                    error
                        ? "border-red-100 bg-red-50 text-red-500"
                        : "border-[#587C8D]/20 bg-[#587C8D]/10 text-[#587C8D]"
                }
            `}
        >
            {children}
        </div>
    );
}

const inputClass = `
    mt-2
    w-full
    rounded-xl
    border
    border-[#CBD9E6]/75
    bg-[#F8FAFC]
    px-4
    py-3
    text-[10px]
    font-semibold
    text-[#2F416D]
    outline-none
    transition-all
    placeholder:text-[#587C8D]/35
    focus:border-[#587C8D]/60
    focus:bg-white
    focus:ring-4
    focus:ring-[#CBD9E6]/20
`;

const primaryButtonClass = `
    mt-4
    flex
    w-full
    items-center
    justify-center
    gap-2
    rounded-xl
    bg-[#2F416D]
    py-3
    text-[9px]
    font-bold
    text-white
    transition
    hover:bg-[#25365B]
    disabled:cursor-not-allowed
    disabled:opacity-40
`;

const primarySmallButtonClass = `
    flex
    items-center
    justify-center
    gap-1.5
    rounded-xl
    bg-[#2F416D]
    px-5
    py-2.5
    text-[9px]
    font-bold
    text-white
    transition
    hover:bg-[#25365B]
    disabled:cursor-not-allowed
    disabled:opacity-40
`;

const secondaryButtonClass = `
    flex
    items-center
    gap-1.5
    rounded-xl
    border
    border-[#CBD9E6]
    bg-white
    px-4
    py-2.5
    text-[9px]
    font-bold
    text-[#587C8D]
    transition
    hover:bg-[#F5EFEB]/50
    hover:text-[#2F416D]
    disabled:cursor-not-allowed
    disabled:opacity-40
`;