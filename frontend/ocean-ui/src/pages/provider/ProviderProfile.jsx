import { useEffect, useRef, useState } from "react";

import {
    BadgeCheck,
    ChevronDown,
    CircleCheck,
    Clock3,
    FileText,
    Image,
    Info,
    Mail,
    MapPin,
    PawPrint,
    Pencil,
    Phone,
    Search,
    ShieldCheck,
    Store,
    User,
} from "lucide-react";

import {
    getAllProvinces,
    getCommunesByProvince,
} from "../../api/AreaApi";

import { API_BASE_URL } from "../../api/apiClient";

import {
    getProviderCurrentOpenStatus,
    getProviderProfile,
    updateOwnerInfo,
    updateProviderAddressLocation,
    updateProviderProfile,
    uploadProviderAvatar,
    uploadProviderCover,
} from "../../api/ProviderApi";

import { useAuth } from "../../context/AuthContext";
import ProviderServiceAreaSection from "./ProviderServiceAreaSection";

const DEFAULT_AVATAR =
    "https://placehold.co/200x200/CBD9E6/2F416D?text=OCEAN";

const DEFAULT_COVER =
    "https://placehold.co/1600x360/F5EFEB/2F416D?text=OCEAN";

// Danh sách tỉnh / xã được tải từ AreaApi.

export default function ProviderProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [avatarFile, setAvatarFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);
    const [currentOpen, setCurrentOpen] = useState(null);

    // =====================================================
    // ADDRESS STATE
    // =====================================================

    const [activeDropdown, setActiveDropdown] = useState("");
    const [selectedProvince, setSelectedProvince] = useState("");
    const [selectedWard, setSelectedWard] = useState("");

    const [searchProvinceKeyword, setSearchProvinceKeyword] =
        useState("");

    const [searchWardKeyword, setSearchWardKeyword] =
        useState("");

    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);

    const provinceRef = useRef(null);
    const wardRef = useRef(null);

    const { user } = useAuth();

    // =====================================================
    // FORM DATA
    // =====================================================

    const [formData, setFormData] = useState({
        shopName: "",
        description: "",
        shopPhone: "",
        avatarUrl: "",
        coverUrl: "",
        fullName: "",
        email: "",
        ownerPhone: "",
        dateOfBirth: "",
        gender: "",
        addressDetail: "",
    });

    const formatProviderType = (type) => {
        if (type === "INDIVIDUAL") return "Cá nhân";
        if (type === "ORGANIZATION") return "Tổ chức";
        return type || "Chưa cập nhật";
    };

    // =====================================================
    // CLOSE DROPDOWNS WHEN CLICKING OUTSIDE
    // =====================================================

    useEffect(() => {
        const handler = (e) => {
            if (
                provinceRef.current &&
                !provinceRef.current.contains(e.target) &&
                wardRef.current &&
                !wardRef.current.contains(e.target)
            ) {
                setActiveDropdown("");
            }
        };

        document.addEventListener("mousedown", handler);

        return () =>
            document.removeEventListener("mousedown", handler);
    }, []);

    // =====================================================
    // LOAD PROVINCES
    // =====================================================

    useEffect(() => {
        const loadProvinces = async () => {
            try {
                const data = await getAllProvinces();
                setProvinces(data);
            } catch (e) {
                console.error(e);
            }
        };

        loadProvinces();
    }, []);

    // =====================================================
    // LOAD PROVIDER PROFILE
    // =====================================================

    useEffect(() => {
        if (!user?.authId) return;

        const fetchProfile = async () => {
            try {
                const data = await getProviderProfile(user.authId);

                setProfile(data);

                setFormData({
                    shopName: data.shopName || "",
                    description: data.description || "",
                    shopPhone: data.shopPhone || "",
                    avatarUrl: data.avatarUrl || "",
                    coverUrl: data.coverUrl || "",
                    fullName: data.ownerFullName || "",
                    email: data.ownerEmail || "",
                    ownerPhone: data.ownerPhone || "",
                    dateOfBirth: data.ownerDateOfBirth || "",
                    gender: data.ownerGender || "",
                    addressDetail: data.addressDetail || "",
                });

                if (data.provinceCode) {
                    setSelectedProvince(data.provinceCode);

                    const communeData =
                        await getCommunesByProvince(
                            data.provinceCode
                        );

                    setCommunes(communeData);
                }

                if (data.communeCode) {
                    setSelectedWard(data.communeCode);
                }
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [user]);

    // =====================================================
    // CURRENT OPEN STATUS
    // =====================================================

    useEffect(() => {
        if (!user?.authId || !profile) return;

        if (profile.providerType !== "ORGANIZATION") {
            setCurrentOpen(null);
            return;
        }

        let cancelled = false;

        const fetchCurrentOpenStatus = async () => {
            try {
                const data =
                    await getProviderCurrentOpenStatus(
                        user.authId
                    );

                if (!cancelled) {
                    setCurrentOpen(
                        data === true || data === "true"
                    );
                }
            } catch (error) {
                console.error(
                    "Không thể kiểm tra trạng thái mở cửa thực tế:",
                    error
                );

                if (!cancelled) {
                    setCurrentOpen(null);
                }
            }
        };

        fetchCurrentOpenStatus();

        const intervalId = window.setInterval(
            fetchCurrentOpenStatus,
            60000
        );

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
        };
    }, [
        user?.authId,
        profile?.providerType,
        profile?.isOpen,
        profile?.status,
    ]);

    // =====================================================
    // AVATAR PREVIEW
    // =====================================================

    const handleAvatarPreview = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setAvatarFile(file);

        setFormData({
            ...formData,
            avatarUrl: URL.createObjectURL(file),
        });
    };

    // =====================================================
    // COVER PREVIEW
    // =====================================================

    const handleCoverPreview = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        setCoverFile(file);

        setFormData({
            ...formData,
            coverUrl: URL.createObjectURL(file),
        });
    };

    // =====================================================
    // SAVE PROFILE
    // =====================================================

    const handleSave = async () => {
        try {
            const userId = user?.authId;

            await updateProviderProfile(userId, {
                shopName: formData.shopName,
                description: formData.description,
                shopPhone: formData.shopPhone,
                addressDetail: formData.addressDetail,
                provinceCode: selectedProvince,
                communeCode: selectedWard,
            });

            await updateOwnerInfo(userId, {
                fullName: formData.fullName,
                email: formData.email,
                phone: formData.ownerPhone,
                dateOfBirth: formData.dateOfBirth,
                gender: formData.gender,
            });

            if (avatarFile) {
                await uploadProviderAvatar(
                    userId,
                    avatarFile
                );
            }

            if (coverFile) {
                await uploadProviderCover(
                    userId,
                    coverFile
                );
            }

            const refreshed =
                await getProviderProfile(userId);

            setProfile(refreshed);

            setFormData({
                shopName: refreshed.shopName || "",
                description: refreshed.description || "",
                shopPhone: refreshed.shopPhone || "",
                avatarUrl: refreshed.avatarUrl || "",
                coverUrl: refreshed.coverUrl || "",
                fullName: refreshed.ownerFullName || "",
                email: refreshed.ownerEmail || "",
                ownerPhone: refreshed.ownerPhone || "",
                dateOfBirth:
                    refreshed.ownerDateOfBirth || "",
                gender: refreshed.ownerGender || "",
                addressDetail:
                    refreshed.addressDetail ||
                    formData.addressDetail,
            });

            setAvatarFile(null);
            setCoverFile(null);
            setEditing(false);

            alert("Cập nhật hồ sơ thành công");
        } catch (error) {
            console.error(error);
            alert("Cập nhật thất bại");
        }
    };

    // =====================================================
    // UPDATE ADDRESS LOCATION
    // =====================================================

    const handleUpdateAddressLocation = async () => {
        try {
            await updateProviderAddressLocation(
                user?.authId
            );

            alert(
                "Cập nhật tọa độ cửa hàng thành công."
            );
        } catch (error) {
            console.error(error);

            alert(
                error.response?.data ||
                "Cập nhật tọa độ cửa hàng thất bại."
            );
        }
    };

    // =====================================================
    // ADDRESS HELPERS
    // =====================================================

    const filteredProvinces = provinces.filter((p) =>
        p.name
            .toLowerCase()
            .includes(searchProvinceKeyword.toLowerCase())
    );

    const availableWards = communes.filter((w) =>
        w.name
            .toLowerCase()
            .includes(searchWardKeyword.toLowerCase())
    );

    const selectedProvinceLabel =
        provinces.find(
            (p) => p.code === selectedProvince
        )?.name || "Chọn tỉnh / thành phố";

    const selectedWardLabel =
        communes.find(
            (c) => c.code === selectedWard
        )?.name ||
        (selectedProvince
            ? "Chọn xã / phường"
            : "Vui lòng chọn tỉnh trước");

    const fullAddressDisplay = () => {
        const parts = [];

        if (formData.addressDetail) {
            parts.push(formData.addressDetail);
        }

        if (selectedWard) {
            const ward = communes.find(
                (item) => item.code === selectedWard
            );

            if (ward) {
                parts.push(ward.name);
            }
        }

        if (selectedProvince) {
            const province = provinces.find(
                (item) => item.code === selectedProvince
            );

            if (province) {
                parts.push(province.name);
            }
        }

        return parts.join(", ") || "Chưa cập nhật";
    };

    // =====================================================
    // LOADING STATE
    // =====================================================

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] px-4 py-4 xl:px-5">
                <div className="max-w-[1440px] mx-auto bg-white rounded-lg border border-[#DDE5EC] p-5 text-[#2F416D] text-[11px] font-medium shadow-sm">
                    Đang tải thông tin hồ sơ...
                </div>
            </div>
        );
    }

    // =====================================================
    // ERROR STATE
    // =====================================================

    if (!profile) {
        return (
            <div className="min-h-screen bg-[#F5EFEB] px-4 py-4 xl:px-5">
                <div className="max-w-[1440px] mx-auto bg-white rounded-lg border border-[#DDE5EC] p-5 text-red-600 text-[11px] font-medium shadow-sm">
                    Không thể tải thông tin hồ sơ nhà cung cấp.
                </div>
            </div>
        );
    }

    // =====================================================
    // IMAGE URL HELPERS
    // =====================================================

    const getImageUrl = (url, fallback) => {
        if (!url) return fallback;

        if (url.startsWith("blob:")) {
            return url;
        }

        if (url.startsWith("http")) {
            return url;
        }

        return `${API_BASE_URL}${url}`;
    };

    const avatarUrl = getImageUrl(
        formData.avatarUrl || profile.avatarUrl,
        DEFAULT_AVATAR
    );

    const coverUrl = getImageUrl(
        formData.coverUrl || profile.coverUrl,
        DEFAULT_COVER
    );

    const shopPhone =
        profile.shopPhone || "Chưa cập nhật";

    const description =
        profile.description || "Chưa có mô tả cửa hàng.";

    const serviceCategory =
        profile.serviceCategoryName || "Chưa cập nhật";

    // =====================================================
    // PROVIDER ACTIVITY STATUS
    // =====================================================

    const activityStatus = (() => {
        if (profile.providerType !== "ORGANIZATION") {
            return profile.isOpen
                ? {
                    label: "Đang hoạt động",
                    color: "green",
                    icon: <CircleCheck size={12} />,
                }
                : {
                    label: "Tạm đóng",
                    color: "amber",
                    icon: <Clock3 size={12} />,
                };
        }

        if (profile.status !== "ACTIVE") {
            return {
                label: "Không hoạt động",
                color: "gray",
                icon: <Clock3 size={12} />,
            };
        }

        if (!profile.isOpen) {
            return {
                label: "Tạm đóng cửa",
                color: "amber",
                icon: <Clock3 size={12} />,
            };
        }

        if (currentOpen === true) {
            return {
                label: "Đang mở",
                color: "green",
                icon: <CircleCheck size={12} />,
            };
        }

        if (currentOpen === false) {
            return {
                label: "Đã đóng cửa",
                color: "amber",
                icon: <Clock3 size={12} />,
            };
        }

        return {
            label: "Đang kiểm tra trạng thái",
            color: "gray",
            icon: <Clock3 size={12} />,
        };
    })();

    // =====================================================
    // MAIN UI
    // =====================================================

    return (
        <div className="min-h-screen bg-[#F5EFEB] px-4 pt-3 pb-5 xl:px-5">
            <div className="max-w-[1440px] mx-auto space-y-3.5">
                {/* =========================================
                    HEADER PROFILE CARD
                ========================================= */}

                <section className="bg-white rounded-lg shadow-sm border border-[#DDE5EC] overflow-hidden">
                    {/* COVER IMAGE */}

                    <div className="relative h-[190px] md:h-[220px] overflow-hidden">
                        <img
                            src={coverUrl}
                            alt="Ảnh bìa cửa hàng"
                            className="w-full h-full object-cover object-center"
                        />

                        <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-black/5 to-black/25" />

                        {editing && (
                            <label className="absolute right-4 bottom-3 bg-white/95 text-[#2F416D] px-3 h-8 rounded-md text-[10px] font-semibold flex items-center gap-1.5 hover:bg-white shadow-sm cursor-pointer">
                                <Image size={13} />
                                Đổi ảnh bìa

                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleCoverPreview}
                                    className="hidden"
                                />
                            </label>
                        )}
                    </div>

                    {/* PROFILE SUMMARY */}

                    <div className="px-4 md:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-3.5 min-w-0">
                            {/* AVATAR */}

                            <div className="relative -mt-9 shrink-0">
                                <img
                                    src={avatarUrl}
                                    alt="Ảnh đại diện nhà cung cấp"
                                    className="w-[88px] h-[88px] rounded-lg object-cover bg-white border-[3px] border-white shadow-sm"
                                />

                                {editing && (
                                    <label className="absolute -right-1.5 -bottom-1.5 bg-[#2F416D] text-white p-1.5 rounded-full shadow-sm cursor-pointer hover:bg-[#587C8D] transition-colors">
                                        <Image size={12} />

                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={
                                                handleAvatarPreview
                                            }
                                            className="hidden"
                                        />
                                    </label>
                                )}
                            </div>

                            {/* PROVIDER INFORMATION */}

                            <div className="min-w-0">
                                <h1 className="text-[18px] font-bold text-[#2F416D] leading-tight">
                                    {profile.shopName ||
                                        "Chưa cập nhật tên cửa hàng"}
                                </h1>

                                <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[10px] text-[#587C8D]">
                                    <span className="flex items-center gap-1.5">
                                        <PawPrint size={13} />
                                        {serviceCategory}
                                    </span>

                                    <span className="text-[#A7B2C3]">
                                        |
                                    </span>

                                    <span className="flex items-center gap-1.5">
                                        <Phone size={13} />
                                        {shopPhone}
                                    </span>
                                </div>

                                {/* STATUS BADGES */}

                                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    <StatusBadge
                                        color={
                                            activityStatus.color
                                        }
                                        icon={
                                            activityStatus.icon
                                        }
                                    >
                                        {activityStatus.label}
                                    </StatusBadge>

                                    <StatusBadge
                                        color="blue"
                                        icon={
                                            <ShieldCheck
                                                size={12}
                                            />
                                        }
                                    >
                                        {profile.status ===
                                            "ACTIVE"
                                            ? "Đã xác thực"
                                            : profile.status}
                                    </StatusBadge>
                                </div>
                            </div>
                        </div>

                        {/* EDIT / SAVE BUTTON */}

                        <button
                            type="button"
                            onClick={() => {
                                if (editing) {
                                    handleSave();
                                } else {
                                    setEditing(true);
                                }
                            }}
                            className="h-8 shrink-0 bg-[#2F416D] text-white px-3.5 rounded-md flex items-center justify-center gap-1.5 hover:bg-[#587C8D] text-[10px] font-semibold shadow-sm transition-colors"
                        >
                            <Pencil size={13} />

                            {editing
                                ? "Lưu thay đổi"
                                : "Chỉnh sửa hồ sơ"}
                        </button>
                    </div>
                </section>

                {/* =========================================
                    MAIN INFORMATION CARDS
                ========================================= */}

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                    {/* =========================================
                        THÔNG TIN CỬA HÀNG
                    ========================================= */}

                    <Card
                        title="Thông tin cửa hàng"
                        icon={<Store size={17} />}
                        tone="blue"
                    >
                        {/* TÊN CỬA HÀNG */}

                        <InfoGrid
                            label="Tên cửa hàng"
                            value={
                                editing ? (
                                    <InputField
                                        value={
                                            formData.shopName
                                        }
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                shopName:
                                                    value,
                                            })
                                        }
                                    />
                                ) : (
                                    profile.shopName ||
                                    "Chưa cập nhật"
                                )
                            }
                        />

                        {/* LOẠI NHÀ CUNG CẤP */}

                        <InfoGrid
                            label="Loại nhà cung cấp"
                            value={formatProviderType(
                                profile.providerType
                            )}
                        />

                        {/* DANH MỤC DỊCH VỤ */}

                        <InfoGrid
                            label="Danh mục dịch vụ"
                            value={serviceCategory}
                        />

                        {/* SỐ ĐIỆN THOẠI CỬA HÀNG */}

                        <InfoGrid
                            label="Số điện thoại"
                            value={
                                editing ? (
                                    <InputField
                                        value={
                                            formData.shopPhone
                                        }
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                shopPhone:
                                                    value,
                                            })
                                        }
                                    />
                                ) : (
                                    shopPhone
                                )
                            }
                        />

                        {/* =====================================
                            ĐỊA CHỈ CỬA HÀNG
                        ===================================== */}

                        <InfoGrid
                            label="Địa chỉ"
                            value={
                                editing ? (
                                    <AddressEditor
                                        addressDetail={
                                            formData.addressDetail
                                        }
                                        onAddressDetailChange={(
                                            value
                                        ) =>
                                            setFormData({
                                                ...formData,
                                                addressDetail:
                                                    value,
                                            })
                                        }
                                        selectedProvince={
                                            selectedProvince
                                        }
                                        selectedWard={
                                            selectedWard
                                        }
                                        onProvinceChange={async (
                                            code
                                        ) => {
                                            setSelectedProvince(
                                                code
                                            );

                                            setSelectedWard("");
                                            setCommunes([]);

                                            if (!code) return;

                                            try {
                                                const data =
                                                    await getCommunesByProvince(
                                                        code
                                                    );

                                                setCommunes(
                                                    data
                                                );
                                            } catch (error) {
                                                console.error(
                                                    error
                                                );
                                            }
                                        }}
                                        onWardChange={
                                            setSelectedWard
                                        }
                                        activeDropdown={
                                            activeDropdown
                                        }
                                        setActiveDropdown={
                                            setActiveDropdown
                                        }
                                        searchProvinceKeyword={
                                            searchProvinceKeyword
                                        }
                                        setSearchProvinceKeyword={
                                            setSearchProvinceKeyword
                                        }
                                        searchWardKeyword={
                                            searchWardKeyword
                                        }
                                        setSearchWardKeyword={
                                            setSearchWardKeyword
                                        }
                                        filteredProvinces={
                                            filteredProvinces
                                        }
                                        availableWards={
                                            availableWards
                                        }
                                        selectedProvinceLabel={
                                            selectedProvinceLabel
                                        }
                                        selectedWardLabel={
                                            selectedWardLabel
                                        }
                                        provinceRef={
                                            provinceRef
                                        }
                                        wardRef={wardRef}
                                    />
                                ) : (
                                    <span className="flex items-start gap-1.5">
                                        <MapPin
                                            size={13}
                                            className="mt-0.5 shrink-0 text-[#587C8D]"
                                        />

                                        {fullAddressDisplay()}
                                    </span>
                                )
                            }
                        />

                        {/* =====================================
                            CẬP NHẬT TỌA ĐỘ CỬA HÀNG
                        ===================================== */}

                        {profile?.providerType ===
                            "ORGANIZATION" && (
                                <button
                                    type="button"
                                    onClick={
                                        handleUpdateAddressLocation
                                    }
                                    className="mt-2.5 inline-flex h-8 items-center justify-center gap-1.5 px-3 rounded-md bg-[#2F416D] text-white text-[10px] font-semibold hover:bg-[#587C8D] transition-colors shadow-sm"
                                >
                                    <MapPin size={13} />

                                    Cập nhật tọa độ cửa hàng
                                </button>
                            )}

                        {/* =====================================
                            MÔ TẢ CỬA HÀNG
                        ===================================== */}

                        {editing ? (
                            <div className="mt-3 rounded-lg border border-[#D9E6F8] bg-[#EEF5FF] p-3">
                                <p className="text-[11px] font-semibold mb-1.5 text-[#2F416D]">
                                    Mô tả cửa hàng
                                </p>

                                <textarea
                                    value={
                                        formData.description
                                    }
                                    onChange={(event) =>
                                        setFormData({
                                            ...formData,
                                            description:
                                                event.target
                                                    .value,
                                        })
                                    }
                                    rows={4}
                                    className="w-full rounded-md border border-[#CBD9E6] px-3 py-2 text-[11px] outline-none focus:ring-2 focus:ring-[#587C8D]/30 resize-y"
                                    placeholder="Nhập mô tả cửa hàng"
                                />
                            </div>
                        ) : (
                            <HighlightBox
                                tone="blue"
                                icon={
                                    <FileText size={17} />
                                }
                                title="Mô tả cửa hàng"
                                content={description}
                            />
                        )}
                    </Card>

                    {/* =========================================
                        THÔNG TIN CHỦ SỞ HỮU
                    ========================================= */}

                    <Card
                        title="Thông tin chủ sở hữu"
                        icon={<User size={17} />}
                        tone="beige"
                    >
                        {/* HỌ TÊN */}

                        <InfoGrid
                            label="Họ tên"
                            value={
                                editing ? (
                                    <InputField
                                        value={
                                            formData.fullName
                                        }
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                fullName:
                                                    value,
                                            })
                                        }
                                    />
                                ) : (
                                    profile.ownerFullName ||
                                    "Chưa cập nhật"
                                )
                            }
                        />

                        {/* EMAIL */}

                        <InfoGrid
                            label="Email"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.email}
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                email: value,
                                            })
                                        }
                                    />
                                ) : (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Mail size={13} />

                                        {profile.ownerEmail ||
                                            "Chưa cập nhật"}
                                    </span>
                                )
                            }
                        />

                        {/* SỐ ĐIỆN THOẠI */}

                        <InfoGrid
                            label="Số điện thoại"
                            value={
                                editing ? (
                                    <InputField
                                        value={
                                            formData.ownerPhone
                                        }
                                        onChange={(value) =>
                                            setFormData({
                                                ...formData,
                                                ownerPhone:
                                                    value,
                                            })
                                        }
                                    />
                                ) : (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Phone size={13} />

                                        {profile.ownerPhone ||
                                            "Chưa cập nhật"}
                                    </span>
                                )
                            }
                        />

                        {/* NGÀY SINH */}

                        <InfoGrid
                            label="Ngày sinh"
                            value={
                                editing ? (
                                    <input
                                        type="date"
                                        value={
                                            formData.dateOfBirth
                                        }
                                        onChange={(event) =>
                                            setFormData({
                                                ...formData,
                                                dateOfBirth:
                                                    event.target
                                                        .value,
                                            })
                                        }
                                        className="w-full h-8 rounded-md border border-[#CBD9E6] px-2.5 text-[11px] outline-none focus:ring-2 focus:ring-[#587C8D]/30"
                                    />
                                ) : (
                                    profile.ownerDateOfBirth ||
                                    "Chưa cập nhật"
                                )
                            }
                        />

                        {/* GIỚI TÍNH */}

                        <InfoGrid
                            label="Giới tính"
                            value={
                                editing ? (
                                    <select
                                        value={formData.gender}
                                        onChange={(event) =>
                                            setFormData({
                                                ...formData,
                                                gender:
                                                    event.target
                                                        .value,
                                            })
                                        }
                                        className="w-full h-8 rounded-md border border-[#CBD9E6] px-2.5 text-[11px] outline-none focus:ring-2 focus:ring-[#587C8D]/30 bg-white"
                                    >
                                        <option value="">
                                            Chọn giới tính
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
                                ) : (
                                    profile.ownerGender ||
                                    "Chưa cập nhật"
                                )
                            }
                        />

                        {/* VAI TRÒ */}

                        <HighlightBox
                            tone="beige"
                            icon={<BadgeCheck size={17} />}
                            title="Vai trò"
                            content="Chủ sở hữu và người quản lý chính của hồ sơ nhà cung cấp."
                        />
                    </Card>
                </div>

                {/* =========================================
                    KHU VỰC HOẠT ĐỘNG
                ========================================= */}

                <ProviderServiceAreaSection />

                {/* =========================================
                    NOTE BANNER
                ========================================= */}

                <div className="relative overflow-hidden bg-gradient-to-r from-[#EEF7FB] to-[#F7FBFD] text-[#2F416D] rounded-lg px-4 py-3.5 flex items-center gap-3 border border-[#CBD9E6]/80 shadow-sm">
                    <div className="w-8 h-8 rounded-full border border-[#2F416D]/30 bg-white/60 flex items-center justify-center shrink-0 z-10">
                        <Info size={16} />
                    </div>
                </div>

                {/* NOTE CONTENT */}

                <div className="z-10">
                    <h3 className="text-[12px] font-bold mb-0.5">
                        Lưu ý
                    </h3>

                    <p className="text-[10px] leading-[1.6] text-[#587C8D]">
                        Nếu bạn muốn thay đổi thông tin quan trọng
                        như loại nhà cung cấp hoặc danh mục dịch vụ,
                        vui lòng liên hệ admin để được hỗ trợ.
                    </p>
                </div>

                {/* DECORATION */}

                <div className="absolute right-8 bottom-[-18px] w-28 h-28 rounded-full bg-[#CBD9E6]/35" />

                <div className="absolute right-16 bottom-3 w-14 h-10 rounded-lg bg-white/60 rotate-[-8deg] shadow-sm" />
            </div>
        </div>
    );
}

// =====================================================
// ADDRESS EDITOR COMPONENT
// =====================================================

function AddressEditor({
    addressDetail,
    onAddressDetailChange,
    selectedProvince,
    selectedWard,
    onProvinceChange,
    onWardChange,
    activeDropdown,
    setActiveDropdown,
    searchProvinceKeyword,
    setSearchProvinceKeyword,
    searchWardKeyword,
    setSearchWardKeyword,
    filteredProvinces,
    availableWards,
    selectedProvinceLabel,
    selectedWardLabel,
    provinceRef,
    wardRef,
}) {
    return (
        <div className="flex flex-col gap-2 w-full">
            {/* =========================================
                ĐỊA CHỈ CHI TIẾT
            ========================================= */}

            <input
                type="text"
                value={addressDetail}
                onChange={(event) =>
                    onAddressDetailChange(event.target.value)
                }
                placeholder="Số nhà, tên đường, khu phố..."
                className="w-full h-8 rounded-md border border-[#CBD9E6] px-2.5 text-[11px] text-[#2F416D] outline-none focus:ring-2 focus:ring-[#587C8D]/30 bg-white"
            />

            {/* =========================================
                TỈNH / THÀNH PHỐ VÀ XÃ / PHƯỜNG
            ========================================= */}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {/* =====================================
                    TỈNH / THÀNH PHỐ
                ===================================== */}

                <div
                    className="flex flex-col gap-1 relative min-w-0"
                    ref={provinceRef}
                >
                    <span className="text-[9px] text-[#587C8D] uppercase font-semibold tracking-wide">
                        Tỉnh / Thành phố
                    </span>

                    <button
                        type="button"
                        onClick={() =>
                            setActiveDropdown(
                                activeDropdown === "province"
                                    ? ""
                                    : "province"
                            )
                        }
                        className={`w-full h-8 flex items-center justify-between gap-1.5 border rounded-md px-2.5 text-[10px] font-medium transition-colors ${activeDropdown === "province"
                            ? "border-[#587C8D] bg-[#EEF5FF] text-[#2F416D]"
                            : "border-[#CBD9E6] bg-white text-[#172B4D] hover:bg-[#F3F8FC]"
                            }`}
                    >
                        <span className="truncate text-left">
                            {selectedProvinceLabel}
                        </span>

                        <ChevronDown
                            size={12}
                            className={`text-[#587C8D] transition-transform shrink-0 ${activeDropdown === "province"
                                ? "rotate-180"
                                : ""
                                }`}
                        />
                    </button>

                    {/* DANH SÁCH TỈNH */}

                    {activeDropdown === "province" && (
                        <div className="absolute left-0 top-[calc(100%+4px)] w-full min-w-[180px] bg-white border border-[#D9E6F2] rounded-lg shadow-lg z-50 p-2 flex flex-col gap-1.5">
                            {/* TÌM KIẾM TỈNH */}

                            <div className="relative">
                                <Search
                                    size={12}
                                    className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#587C8D]/60 pointer-events-none"
                                />

                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Tìm tỉnh / thành phố..."
                                    value={
                                        searchProvinceKeyword
                                    }
                                    onChange={(event) =>
                                        setSearchProvinceKeyword(
                                            event.target.value
                                        )
                                    }
                                    className="w-full h-8 bg-[#F3F8FC] text-[#2F416D] text-[10px] border border-[#D9E6F2] rounded-md pl-7 pr-2 outline-none focus:border-[#587C8D]/50"
                                />
                            </div>

                            {/* DANH SÁCH */}

                            <div className="max-h-44 overflow-y-auto flex flex-col gap-0.5 pr-0.5">
                                {/* TOÀN QUỐC */}

                                <button
                                    type="button"
                                    onClick={() => {
                                        onProvinceChange("");
                                        setActiveDropdown("");
                                        setSearchProvinceKeyword(
                                            ""
                                        );
                                    }}
                                    className="w-full text-left px-2.5 py-1.5 text-[10px] text-[#587C8D] hover:bg-[#F3F8FC] rounded-md transition-colors"
                                >
                                    -- Toàn quốc --
                                </button>

                                {/* PROVINCES */}

                                {filteredProvinces.map(
                                    (province) => (
                                        <button
                                            type="button"
                                            key={
                                                province.code
                                            }
                                            onClick={() => {
                                                onProvinceChange(
                                                    province.code
                                                );

                                                setActiveDropdown(
                                                    ""
                                                );

                                                setSearchProvinceKeyword(
                                                    ""
                                                );
                                            }}
                                            className={`w-full text-left px-2.5 py-1.5 text-[10px] rounded-md transition-colors ${selectedProvince ===
                                                province.code
                                                ? "bg-[#EEF5FF] text-[#2F416D] font-semibold"
                                                : "text-[#172B4D] hover:bg-[#F3F8FC]"
                                                }`}
                                        >
                                            {province.name}
                                        </button>
                                    )
                                )}

                                {/* KHÔNG CÓ KẾT QUẢ */}

                                {filteredProvinces.length ===
                                    0 && (
                                        <span className="text-[10px] text-[#587C8D]/70 p-2 text-center">
                                            Không tìm thấy tỉnh /
                                            thành phố
                                        </span>
                                    )}
                            </div>
                        </div>
                    )}
                </div>

                {/* =====================================
                    XÃ / PHƯỜNG
                ===================================== */}

                <div
                    className="flex flex-col gap-1 relative min-w-0"
                    ref={wardRef}
                >
                    <span className="text-[9px] text-[#587C8D] uppercase font-semibold tracking-wide">
                        Xã / Phường
                    </span>

                    <button
                        type="button"
                        disabled={!selectedProvince}
                        onClick={() =>
                            selectedProvince &&
                            setActiveDropdown(
                                activeDropdown === "ward"
                                    ? ""
                                    : "ward"
                            )
                        }
                        className={`w-full h-8 flex items-center justify-between gap-1.5 border rounded-md px-2.5 text-[10px] font-medium transition-colors ${!selectedProvince
                            ? "border-[#E8EFF5] bg-[#F6F8FB] text-[#A7B2C3] cursor-not-allowed"
                            : activeDropdown === "ward"
                                ? "border-[#587C8D] bg-[#EEF5FF] text-[#2F416D]"
                                : "border-[#CBD9E6] bg-white text-[#172B4D] hover:bg-[#F3F8FC]"
                            }`}
                    >
                        <span className="truncate text-left">
                            {selectedWardLabel}
                        </span>

                        <ChevronDown
                            size={12}
                            className={`text-[#587C8D] transition-transform shrink-0 ${activeDropdown === "ward"
                                ? "rotate-180"
                                : ""
                                }`}
                        />
                    </button>

                    {/* DANH SÁCH XÃ / PHƯỜNG */}

                    {selectedProvince &&
                        activeDropdown === "ward" && (
                            <div className="absolute left-0 top-[calc(100%+4px)] w-full min-w-[180px] bg-white border border-[#D9E6F2] rounded-lg shadow-lg z-50 p-2 flex flex-col gap-1.5">
                                {/* TÌM KIẾM */}

                                <div className="relative">
                                    <Search
                                        size={12}
                                        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#587C8D]/60 pointer-events-none"
                                    />

                                    <input
                                        type="text"
                                        autoFocus
                                        placeholder="Tìm xã / phường..."
                                        value={
                                            searchWardKeyword
                                        }
                                        onChange={(event) =>
                                            setSearchWardKeyword(
                                                event.target
                                                    .value
                                            )
                                        }
                                        className="w-full h-8 bg-[#F3F8FC] text-[#2F416D] text-[10px] border border-[#D9E6F2] rounded-md pl-7 pr-2 outline-none focus:border-[#587C8D]/50"
                                    />
                                </div>

                                {/* DANH SÁCH */}

                                <div className="max-h-44 overflow-y-auto flex flex-col gap-0.5 pr-0.5">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            onWardChange("");
                                            setActiveDropdown("");
                                            setSearchWardKeyword(
                                                ""
                                            );
                                        }}
                                        className="w-full text-left px-2.5 py-1.5 text-[10px] text-[#587C8D] hover:bg-[#F3F8FC] rounded-md transition-colors"
                                    >
                                        -- Tất cả --
                                    </button>

                                    {availableWards.map(
                                        (ward) => (
                                            <button
                                                type="button"
                                                key={
                                                    ward.code
                                                }
                                                onClick={() => {
                                                    onWardChange(
                                                        ward.code
                                                    );

                                                    setActiveDropdown(
                                                        ""
                                                    );

                                                    setSearchWardKeyword(
                                                        ""
                                                    );
                                                }}
                                                className={`w-full text-left px-2.5 py-1.5 text-[10px] rounded-md transition-colors ${selectedWard ===
                                                    ward.code
                                                    ? "bg-[#EEF5FF] text-[#2F416D] font-semibold"
                                                    : "text-[#172B4D] hover:bg-[#F3F8FC]"
                                                    }`}
                                            >
                                                {ward.name}
                                            </button>
                                        )
                                    )}

                                    {availableWards.length ===
                                        0 && (
                                            <span className="text-[10px] text-[#587C8D]/70 p-2 text-center">
                                                Không tìm thấy khu vực
                                            </span>
                                        )}
                                </div>
                            </div>
                        )}
                </div>
            </div>
        </div>
    );
}

function Card({
    title,
    icon,
    children,
    tone = "blue",
}) {
    const toneStyle = {
        blue: {
            card: "bg-gradient-to-br from-white via-white to-[#F3F8FC]",
            iconBox: "bg-[#E8F0FB] text-[#2F416D]",
            border: "border-[#D9E6F2]",
        },

        beige: {
            card: "bg-gradient-to-br from-white via-white to-[#FBF6F1]",
            iconBox: "bg-[#F5EFEB] text-[#9A6A3A]",
            border: "border-[#EADDD4]",
        },
    };

    const current = toneStyle[tone];

    return (
        <section
            className={`${current.card} rounded-lg shadow-sm border ${current.border} p-4`}
        >
            {/* CARD HEADER */}

            <div className="flex items-center gap-2.5 text-[#2F416D] mb-3.5">
                <div
                    className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${current.iconBox}`}
                >
                    {icon}
                </div>

                <h2 className="text-[13px] font-bold text-[#2F416D]">
                    {title}
                </h2>
            </div>

            {/* CARD CONTENT */}

            <div className="space-y-0.5">
                {children}
            </div>
        </section>
    );
}

// =====================================================
// INFO GRID
// =====================================================

function InfoGrid({
    label,
    value,
}) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-[125px_minmax(0,1fr)] items-start gap-1 sm:gap-3 px-0.5 py-2 border-b border-[#DDE5EE]/80 last:border-b-0">
            {/* LABEL */}

            <span className="text-[10px] text-[#587C8D] pt-0.5 font-medium">
                {label}
            </span>

            {/* VALUE */}

            <div className="min-w-0 text-[11px] font-semibold text-[#172B4D] break-words">
                {value}
            </div>
        </div>
    );
}

// =====================================================
// HIGHLIGHT BOX
// =====================================================

function HighlightBox({
    tone = "blue",
    icon,
    title,
    content,
}) {
    const toneStyle = {
        blue: "bg-[#EEF5FF] border-[#D9E6F8] text-[#2F416D]",
        beige: "bg-[#F7EFE8] border-[#EADDD4] text-[#7A552E]",
    };

    return (
        <div
            className={`mt-3 rounded-lg border ${toneStyle[tone]} p-3 flex gap-2.5`}
        >
            {/* ICON */}

            <div className="mt-0.5 shrink-0">
                {icon}
            </div>

            {/* CONTENT */}

            <div className="min-w-0">
                <p className="text-[11px] font-semibold mb-1">
                    {title}
                </p>

                <p className="text-[10px] leading-[1.65] text-[#172B4D] whitespace-pre-wrap break-words">
                    {content}
                </p>
            </div>
        </div>
    );
}

// =====================================================
// INPUT FIELD
// =====================================================

function InputField({
    value,
    onChange,
}) {
    return (
        <input
            type="text"
            value={value}
            onChange={(event) =>
                onChange(event.target.value)
            }
            className="w-full h-8 rounded-md border border-[#CBD9E6] px-2.5 text-[11px] text-[#172B4D] bg-white outline-none focus:ring-2 focus:ring-[#587C8D]/30 transition-colors"
        />
    );
}

// =====================================================
// STATUS BADGE
// =====================================================

function StatusBadge({
    children,
    icon,
    color = "green",
}) {
    const style = {
        green: "bg-green-100 text-green-700",
        blue: "bg-[#EEF3FF] text-[#2F416D]",
        amber: "bg-[#FFF4E8] text-[#C97A2B]",
        gray: "bg-[#F1F3F5] text-[#66747D]",
    };

    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-semibold ${style[color]}`}
        >
            {icon}
            {children}
        </span>
    );
}
