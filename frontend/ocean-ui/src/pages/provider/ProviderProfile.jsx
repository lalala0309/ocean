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
    getCommunesByProvince
} from "../../api/AreaApi";

import {
    getProviderProfile,
    getProviderCurrentOpenStatus,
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
    "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?q=80&w=1600&auto=format&fit=crop";

// ─── Dữ liệu tỉnh / xã mẫu ────────────────────────────────────────────────

export default function ProviderProfile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [editing, setEditing] = useState(false);
    const [avatarFile, setAvatarFile] = useState(null);
    const [coverFile, setCoverFile] = useState(null);
    const [currentOpen, setCurrentOpen] = useState(null);

    // ── Address state ──────────────────────────────────────────────
    const [activeDropdown, setActiveDropdown] = useState("");
    const [selectedProvince, setSelectedProvince] = useState("");
    const [selectedWard, setSelectedWard] = useState("");
    const [searchProvinceKeyword, setSearchProvinceKeyword] = useState("");
    const [searchWardKeyword, setSearchWardKeyword] = useState("");
    const [provinces, setProvinces] = useState([]);
    const [communes, setCommunes] = useState([]);
    const provinceRef = useRef(null);
    const wardRef = useRef(null);

    const { user } = useAuth();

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

    // ── Close dropdowns on outside click ──────────────────────────
    useEffect(() => {
        const handler = (e) => {
            if (
                provinceRef.current && !provinceRef.current.contains(e.target) &&
                wardRef.current && !wardRef.current.contains(e.target)
            ) {
                setActiveDropdown("");
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);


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
                        await getCommunesByProvince(data.provinceCode);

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

    useEffect(() => {
        if (!user?.authId || !profile) return;

        if (profile.providerType !== "ORGANIZATION") {
            setCurrentOpen(null);
            return;
        }

        let cancelled = false;

        const fetchCurrentOpenStatus = async () => {
            try {
                const data = await getProviderCurrentOpenStatus(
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

    const handleAvatarPreview = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setAvatarFile(file);
        setFormData({ ...formData, avatarUrl: URL.createObjectURL(file) });
    };

    const handleCoverPreview = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setCoverFile(file);
        setFormData({ ...formData, coverUrl: URL.createObjectURL(file) });
    };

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
            if (avatarFile) await uploadProviderAvatar(userId, avatarFile);
            if (coverFile) await uploadProviderCover(userId, coverFile);
            const refreshed = await getProviderProfile(userId);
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
                dateOfBirth: refreshed.ownerDateOfBirth || "",
                gender: refreshed.ownerGender || "",
                addressDetail: refreshed.addressDetail || formData.addressDetail,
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

    const handleUpdateAddressLocation = async () => {
        try {
            await updateProviderAddressLocation(user?.authId);

            alert("Cập nhật tọa độ cửa hàng thành công.");
        } catch (error) {
            console.error(error);
            alert(error.response?.data || "Cập nhật tọa độ cửa hàng thất bại.");
        }
    };

    // ── Address helpers ────────────────────────────────────────────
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
            p => p.code === selectedProvince
        )?.name || "Chọn tỉnh / thành phố";

    const selectedWardLabel =
        communes.find(
            c => c.code === selectedWard
        )?.name ||
        (selectedProvince
            ? "Chọn xã / phường"
            : "Vui lòng chọn tỉnh trước");

    const fullAddressDisplay = () => {
        const parts = [];
        if (formData.addressDetail) parts.push(formData.addressDetail);
        if (selectedWard) {
            const w = communes.find(x => x.code === selectedWard);
            if (w) parts.push(w.name);
        }
        if (selectedProvince) {
            const p = provinces.find(x => x.code === selectedProvince);
            if (p) parts.push(p.name);
        }
        return parts.join(", ") || "Chưa cập nhật";
    };

    // ──────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="min-h-screen bg-[#F6F8FB] px-6 py-5">
                <div className="max-w-6xl mx-auto bg-white rounded-2xl p-6 text-[#2F416D] shadow-sm">
                    Đang tải thông tin hồ sơ...
                </div>
            </div>
        );
    }

    if (!profile) {
        return (
            <div className="min-h-screen bg-[#F6F8FB] px-6 py-5">
                <div className="max-w-6xl mx-auto bg-white rounded-2xl p-6 text-red-600 shadow-sm">
                    Không thể tải thông tin hồ sơ nhà cung cấp.
                </div>
            </div>
        );
    }

    const getImageUrl = (url, fallback) => {
        if (!url) return fallback;
        if (url.startsWith("blob:")) return url;
        if (url.startsWith("http")) return url;
        return `http://localhost:8083${url}`;
    };

    const avatarUrl = getImageUrl(formData.avatarUrl || profile.avatarUrl, DEFAULT_AVATAR);
    const coverUrl = getImageUrl(formData.coverUrl || profile.coverUrl, DEFAULT_COVER);
    const shopPhone = profile.shopPhone || "Chưa cập nhật";
    const description = profile.description || "Chưa có mô tả cửa hàng.";
    const serviceCategory = profile.serviceCategoryName || "Chưa cập nhật";

    const activityStatus = (() => {
        if (profile.providerType !== "ORGANIZATION") {
            return profile.isOpen
                ? {
                      label: "Đang hoạt động",
                      color: "green",
                      icon: <CircleCheck size={13} />,
                  }
                : {
                      label: "Tạm đóng",
                      color: "amber",
                      icon: <Clock3 size={13} />,
                  };
        }

        if (profile.status !== "ACTIVE") {
            return {
                label: "Không hoạt động",
                color: "gray",
                icon: <Clock3 size={13} />,
            };
        }

        if (!profile.isOpen) {
            return {
                label: "Tạm đóng cửa",
                color: "amber",
                icon: <Clock3 size={13} />,
            };
        }

        if (currentOpen === true) {
            return {
                label: "Đang mở",
                color: "green",
                icon: <CircleCheck size={13} />,
            };
        }

        if (currentOpen === false) {
            return {
                label: "Đã đóng cửa",
                color: "amber",
                icon: <Clock3 size={13} />,
            };
        }

        return {
            label: "Đang kiểm tra trạng thái",
            color: "gray",
            icon: <Clock3 size={13} />,
        };
    })();

    return (
        <div className="min-h-screen bg-[#F6F8FB] px-5 py-5">
            <div className="max-w-7xl mx-auto space-y-2">
                {/* ── Header card ─────────────────────────────────────────── */}
                <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                    <div className="relative h-75 overflow-hidden rounded-t-2xl">
                        <img
                            src={coverUrl}
                            alt="Cover"
                            className="
                                        w-full
                                        h-full
                                        object-cover
                                        object-center
                                    "
                        />
                        <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-black/5 to-black/25" />
                        {editing && (
                            <label className="absolute right-5 bottom-4 bg-white/95 text-[#2F416D] px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-white shadow-sm cursor-pointer">
                                <Image size={16} />
                                Đổi ảnh bìa
                                <input type="file" accept="image/*" onChange={handleCoverPreview} className="hidden" />
                            </label>
                        )}
                    </div>

                    <div className="px-6 py-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-5">
                            <div className="relative -mt-12">
                                <img
                                    src={avatarUrl}
                                    alt="Avatar"
                                    className="w-30 h-30 rounded-2xl object-cover bg-white border-4 border-white shadow-md"
                                />
                                {editing && (
                                    <label className="absolute -right-2 -bottom-2 bg-[#2F416D] text-white p-2 rounded-full shadow-md cursor-pointer">
                                        <Image size={14} />
                                        <input type="file" accept="image/*" onChange={handleAvatarPreview} className="hidden" />
                                    </label>
                                )}
                            </div>

                            <div>
                                <h1 className="text-2xl font-bold text-[#172B4D]">
                                    {profile.shopName || "Chưa cập nhật tên cửa hàng"}
                                </h1>
                                <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-[#587C8D]">
                                    <span className="flex items-center gap-1.5">
                                        <PawPrint size={16} />
                                        {serviceCategory}
                                    </span>
                                    <span className="text-[#A7B2C3]">|</span>
                                    <span className="flex items-center gap-1.5">
                                        <Phone size={16} />
                                        {shopPhone}
                                    </span>
                                </div>
                                <div className="mt-3 flex flex-wrap items-center gap-2">
                                    <StatusBadge
                                        color={activityStatus.color}
                                        icon={activityStatus.icon}
                                    >
                                        {activityStatus.label}
                                    </StatusBadge>
                                    <StatusBadge color="blue" icon={<ShieldCheck size={13} />}>
                                        {profile.status === "ACTIVE" ? "Đã xác thực" : profile.status}
                                    </StatusBadge>
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => { if (editing) { handleSave(); } else { setEditing(true); } }}
                            className="bg-[#2F416D] text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-[#243456] text-sm font-semibold shadow-sm"
                        >
                            <Pencil size={16} />
                            {editing ? "Lưu thay đổi" : "Chỉnh sửa hồ sơ"}
                        </button>
                    </div>
                </section>

                {/* ── Main cards ──────────────────────────────────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
                    <Card title="Thông tin cửa hàng" icon={<Store size={21} />} tone="blue">
                        <InfoGrid
                            label="Tên cửa hàng"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.shopName}
                                        onChange={(v) => setFormData({ ...formData, shopName: v })}
                                    />
                                ) : (
                                    profile.shopName || "Chưa cập nhật"
                                )
                            }
                        />

                        <InfoGrid
                            label="Loại nhà cung cấp"
                            value={formatProviderType(profile.providerType)}
                        />

                        <InfoGrid label="Danh mục dịch vụ" value={serviceCategory} />

                        <InfoGrid
                            label="Số điện thoại"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.shopPhone}
                                        onChange={(v) => setFormData({ ...formData, shopPhone: v })}
                                    />
                                ) : (
                                    shopPhone
                                )
                            }
                        />

                        {/* ── ĐỊA CHỈ CỬA HÀNG ──────────────────────────────── */}
                        <InfoGrid
                            label="Địa chỉ"
                            value={
                                editing ? (
                                    <AddressEditor
                                        addressDetail={formData.addressDetail}
                                        onAddressDetailChange={(v) => setFormData({ ...formData, addressDetail: v })}
                                        selectedProvince={selectedProvince}
                                        selectedWard={selectedWard}
                                        onProvinceChange={async (code) => {
                                            setSelectedProvince(code);
                                            setSelectedWard("");
                                            setCommunes([]);

                                            if (!code) return;

                                            try {
                                                const data = await getCommunesByProvince(code);
                                                setCommunes(data);
                                            } catch (e) {
                                                console.error(e);
                                            }
                                        }}
                                        onWardChange={setSelectedWard}
                                        activeDropdown={activeDropdown}
                                        setActiveDropdown={setActiveDropdown}
                                        searchProvinceKeyword={searchProvinceKeyword}
                                        setSearchProvinceKeyword={setSearchProvinceKeyword}
                                        searchWardKeyword={searchWardKeyword}
                                        setSearchWardKeyword={setSearchWardKeyword}
                                        filteredProvinces={filteredProvinces}
                                        availableWards={availableWards}
                                        selectedProvinceLabel={selectedProvinceLabel}
                                        selectedWardLabel={selectedWardLabel}
                                        provinceRef={provinceRef}
                                        wardRef={wardRef}
                                    />
                                ) : (
                                    <span className="flex items-start gap-1.5">
                                        <MapPin size={15} className="mt-0.5 shrink-0 text-[#587C8D]" />
                                        {fullAddressDisplay()}
                                    </span>
                                )
                            }
                        />


                        {/*Nút cập nhật vị trí vào provider_addresses*/}
                        {profile?.providerType === "ORGANIZATION" && (
                            <button
                                type="button"
                                onClick={handleUpdateAddressLocation}
                                className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition"
                            >
                                <MapPin size={16} />
                                Cập nhật tọa độ cửa hàng
                            </button>
                        )}

                        {editing ? (
                            <div className="mt-4 rounded-xl border border-[#D9E6F8] bg-[#EEF5FF] p-4">
                                <p className="text-sm font-semibold mb-2 text-[#2F416D]">Mô tả cửa hàng</p>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    rows={4}
                                    className="w-full rounded-lg border border-[#CBD9E6] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#587C8D]/30"
                                    placeholder="Nhập mô tả cửa hàng"
                                />
                            </div>
                        ) : (
                            <HighlightBox
                                tone="blue"
                                icon={<FileText size={22} />}
                                title="Mô tả cửa hàng"
                                content={description}
                            />
                        )}
                    </Card>

                    <Card title="Thông tin chủ sở hữu" icon={<User size={21} />} tone="beige">
                        <InfoGrid
                            label="Họ tên"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.fullName}
                                        onChange={(v) => setFormData({ ...formData, fullName: v })}
                                    />
                                ) : (
                                    profile.ownerFullName || "Chưa cập nhật"
                                )
                            }
                        />

                        <InfoGrid
                            label="Email"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.email}
                                        onChange={(v) => setFormData({ ...formData, email: v })}
                                    />
                                ) : (
                                    <span className="inline-flex items-center gap-2">
                                        <Mail size={15} />
                                        {profile.ownerEmail || "Chưa cập nhật"}
                                    </span>
                                )
                            }
                        />

                        <InfoGrid
                            label="Số điện thoại"
                            value={
                                editing ? (
                                    <InputField
                                        value={formData.ownerPhone}
                                        onChange={(v) => setFormData({ ...formData, ownerPhone: v })}
                                    />
                                ) : (
                                    <span className="inline-flex items-center gap-2">
                                        <Phone size={15} />
                                        {profile.ownerPhone || "Chưa cập nhật"}
                                    </span>
                                )
                            }
                        />

                        <InfoGrid
                            label="Ngày sinh"
                            value={
                                editing ? (
                                    <input
                                        type="date"
                                        value={formData.dateOfBirth}
                                        onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                                        className="w-full rounded-lg border border-[#CBD9E6] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#587C8D]/30"
                                    />
                                ) : (
                                    profile.ownerDateOfBirth || "Chưa cập nhật"
                                )
                            }
                        />

                        <InfoGrid
                            label="Giới tính"
                            value={
                                editing ? (
                                    <select
                                        value={formData.gender}
                                        onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                                        className="w-full rounded-lg border border-[#CBD9E6] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#587C8D]/30"
                                    >
                                        <option value="">Chọn giới tính</option>
                                        <option value="Nam">Nam</option>
                                        <option value="Nữ">Nữ</option>
                                        <option value="Khác">Khác</option>
                                    </select>
                                ) : (
                                    profile.ownerGender || "Chưa cập nhật"
                                )
                            }
                        />

                        <HighlightBox
                            tone="beige"
                            icon={<BadgeCheck size={22} />}
                            title="Vai trò"
                            content="Chủ sở hữu và người quản lý chính của hồ sơ nhà cung cấp."
                        />
                    </Card>
                </div>

                {/* ======================================================
                    KHU VỰC HOẠT ĐỘNG CỦA NHÀ CUNG CẤP
                ====================================================== */}
                <ProviderServiceAreaSection />
                
                {/* ── Note banner ─────────────────────────────────────────── */}
                <div className="relative overflow-hidden bg-gradient-to-r from-[#EEF7FB] to-[#F7FBFD] text-[#2F416D] rounded-2xl px-6 py-5 flex items-center gap-4 border border-[#CBD9E6]/80 shadow-sm">
                    <div className="w-10 h-10 rounded-full border border-[#2F416D]/40 bg-white/60 flex items-center justify-center shrink-0 z-10">
                        <Info size={21} />
                    </div>
                    <div className="z-10">
                        <h3 className="font-bold mb-1">Lưu ý</h3>
                        <p className="text-sm leading-6">
                            Nếu bạn muốn thay đổi thông tin quan trọng như loại nhà cung cấp hoặc danh mục dịch
                            vụ, vui lòng liên hệ admin để được hỗ trợ.
                        </p>
                    </div>
                    <div className="absolute right-8 bottom-[-18px] w-40 h-40 rounded-full bg-[#CBD9E6]/35" />
                    <div className="absolute right-20 bottom-5 w-20 h-14 rounded-xl bg-white/60 rotate-[-8deg] shadow-sm" />
                </div>
            </div>
        </div>
    );
}

// ─── AddressEditor component ───────────────────────────────────────────────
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
            {/* Địa chỉ chi tiết */}
            <input
                value={addressDetail}
                onChange={(e) => onAddressDetailChange(e.target.value)}
                placeholder="Số nhà, tên đường, khu phố..."
                className="w-full rounded-lg border border-[#CBD9E6] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#587C8D]/30"
            />

            {/* Province + Ward dropdowns side by side */}
            <div className="grid grid-cols-2 gap-2">
                {/* ── Tỉnh / Thành phố ── */}
                <div className="flex flex-col gap-0.5 relative" ref={provinceRef}>
                    <span className="text-[10px] text-[#587C8D] uppercase font-semibold tracking-wide">
                        Tỉnh / Thành phố
                    </span>

                    <button
                        type="button"
                        onClick={() =>
                            setActiveDropdown(activeDropdown === "province" ? "" : "province")
                        }
                        className={`w-full flex items-center justify-between border rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${activeDropdown === "province"
                            ? "border-[#587C8D] bg-[#EEF5FF] text-[#2F416D]"
                            : "border-[#CBD9E6] bg-white text-[#172B4D] hover:bg-[#F3F8FC]"
                            }`}
                    >
                        <span className="truncate">{selectedProvinceLabel}</span>
                        <ChevronDown
                            size={13}
                            className={`text-[#587C8D] transition-transform shrink-0 ml-1 ${activeDropdown === "province" ? "rotate-180" : ""
                                }`}
                        />
                    </button>

                    {activeDropdown === "province" && (
                        <div className="absolute left-0 top-[calc(100%+4px)] w-full min-w-[180px] bg-white border border-[#D9E6F2] rounded-xl shadow-lg z-50 p-2 flex flex-col gap-1.5">
                            {/* Search */}
                            <div className="relative">
                                <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#587C8D]/60 pointer-events-none" />
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Tìm tỉnh..."
                                    value={searchProvinceKeyword}
                                    onChange={(e) => setSearchProvinceKeyword(e.target.value)}
                                    className="w-full bg-[#F3F8FC] text-[#2F416D] text-xs border border-[#D9E6F2] rounded-lg pl-7 pr-2 py-1.5 outline-none focus:border-[#587C8D]/50"
                                />
                            </div>

                            {/* List */}
                            <div className="max-h-40 overflow-y-auto flex flex-col gap-0.5 pr-0.5">
                                <div
                                    onClick={() => { onProvinceChange(""); setActiveDropdown(""); setSearchProvinceKeyword(""); }}
                                    className="px-2.5 py-1.5 text-xs text-[#587C8D] hover:bg-[#F3F8FC] cursor-pointer rounded-lg"
                                >
                                    -- Toàn quốc --
                                </div>
                                {filteredProvinces.map((p) => (
                                    <div
                                        key={p.code}
                                        onClick={() => { onProvinceChange(p.code); setActiveDropdown(""); setSearchProvinceKeyword(""); }}
                                        className={`px-2.5 py-1.5 text-xs rounded-lg cursor-pointer transition-colors ${selectedProvince === p.code
                                            ? "bg-[#EEF5FF] text-[#2F416D] font-semibold"
                                            : "text-[#172B4D] hover:bg-[#F3F8FC]"
                                            }`}
                                    >
                                        {p.name}
                                    </div>
                                ))}
                                {filteredProvinces.length === 0 && (
                                    <span className="text-[10px] text-[#587C8D]/60 p-2 text-center">
                                        Không tìm thấy tỉnh
                                    </span>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Xã / Phường ── */}
                <div className="flex flex-col gap-0.5 relative" ref={wardRef}>
                    <span className="text-[10px] text-[#587C8D] uppercase font-semibold tracking-wide">
                        Xã / Phường
                    </span>

                    <button
                        type="button"
                        disabled={!selectedProvince}
                        onClick={() =>
                            selectedProvince &&
                            setActiveDropdown(activeDropdown === "ward" ? "" : "ward")
                        }
                        className={`w-full flex items-center justify-between border rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${!selectedProvince
                            ? "border-[#E8EFF5] bg-[#F6F8FB] text-[#A7B2C3] cursor-not-allowed"
                            : activeDropdown === "ward"
                                ? "border-[#587C8D] bg-[#EEF5FF] text-[#2F416D]"
                                : "border-[#CBD9E6] bg-white text-[#172B4D] hover:bg-[#F3F8FC] cursor-pointer"
                            }`}
                    >
                        <span className="truncate">{selectedWardLabel}</span>
                        <ChevronDown
                            size={13}
                            className={`text-[#587C8D] transition-transform shrink-0 ml-1 ${activeDropdown === "ward" ? "rotate-180" : ""
                                }`}
                        />
                    </button>

                    {selectedProvince && activeDropdown === "ward" && (
                        <div className="absolute left-0 top-[calc(100%+4px)] w-full min-w-[180px] bg-white border border-[#D9E6F2] rounded-xl shadow-lg z-50 p-2 flex flex-col gap-1.5">
                            {/* Search */}
                            <div className="relative">
                                <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#587C8D]/60 pointer-events-none" />
                                <input
                                    type="text"
                                    autoFocus
                                    placeholder="Tìm xã / phường..."
                                    value={searchWardKeyword}
                                    onChange={(e) => setSearchWardKeyword(e.target.value)}
                                    className="w-full bg-[#F3F8FC] text-[#2F416D] text-xs border border-[#D9E6F2] rounded-lg pl-7 pr-2 py-1.5 outline-none focus:border-[#587C8D]/50"
                                />
                            </div>

                            {/* List */}
                            <div className="max-h-40 overflow-y-auto flex flex-col gap-0.5 pr-0.5">
                                <div
                                    onClick={() => { onWardChange(""); setActiveDropdown(""); setSearchWardKeyword(""); }}
                                    className="px-2.5 py-1.5 text-xs text-[#587C8D] hover:bg-[#F3F8FC] cursor-pointer rounded-lg"
                                >
                                    -- Tất cả --
                                </div>
                                {availableWards.map((w) => (
                                    <div
                                        key={w.code}
                                        onClick={() => { onWardChange(w.code); setActiveDropdown(""); setSearchWardKeyword(""); }}
                                        className={`px-2.5 py-1.5 text-xs rounded-lg cursor-pointer transition-colors ${selectedWard === w.code
                                            ? "bg-[#EEF5FF] text-[#2F416D] font-semibold"
                                            : "text-[#172B4D] hover:bg-[#F3F8FC]"
                                            }`}
                                    >
                                        {w.name}
                                    </div>
                                ))}
                                {availableWards.length === 0 && (
                                    <span className="text-[10px] text-[#587C8D]/60 p-2 text-center">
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

// ─── Shared sub-components (unchanged) ────────────────────────────────────
function Card({ title, icon, children, tone = "blue" }) {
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
        <section className={`${current.card} rounded-2xl shadow-sm border ${current.border} p-5`}>
            <div className="flex items-center gap-3 text-[#2F416D] mb-5">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${current.iconBox}`}>
                    {icon}
                </div>
                <h2 className="text-lg font-bold">{title}</h2>
            </div>
            <div className="space-y-1">{children}</div>
        </section>
    );
}

function InfoGrid({ label, value }) {
    return (
        <div className="grid grid-cols-[145px_1fr] items-start gap-4 px-1 py-2.5 border-b border-[#DDE5EE]/80 last:border-b-0">
            <span className="text-sm text-[#587C8D] pt-0.5">{label}</span>
            <span className="text-sm font-semibold text-[#172B4D]">{value}</span>
        </div>
    );
}

function HighlightBox({ tone = "blue", icon, title, content }) {
    const toneStyle = {
        blue: "bg-[#EEF5FF] border-[#D9E6F8] text-[#2F416D]",
        beige: "bg-[#F7EFE8] border-[#EADDD4] text-[#7A552E]",
    };
    return (
        <div className={`mt-4 rounded-xl border ${toneStyle[tone]} p-4 flex gap-3`}>
            <div className="mt-0.5 shrink-0">{icon}</div>
            <div>
                <p className="text-sm font-semibold mb-1">{title}</p>
                <p className="text-sm leading-6 text-[#172B4D]">{content}</p>
            </div>
        </div>
    );
}

function InputField({ value, onChange }) {
    return (
        <input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="w-full rounded-lg border border-[#CBD9E6] px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#587C8D]/30"
        />
    );
}

function StatusBadge({ children, icon, color = "green" }) {
    const style = {
        green: "bg-green-100 text-green-700",
        blue: "bg-[#EEF3FF] text-[#2F416D]",
        amber: "bg-[#FFF4E8] text-[#C97A2B]",
        gray: "bg-[#F1F3F5] text-[#66747D]",
    };
    return (
        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${style[color]}`}>
            {icon}
            {children}
        </span>
    );
}
