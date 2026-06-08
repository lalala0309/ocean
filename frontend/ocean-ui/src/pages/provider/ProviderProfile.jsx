import { useEffect, useState } from "react";

import {
    BadgeCheck,
    CircleCheck,
    FileText,
    Image,
    Info,
    Mail,
    PawPrint,
    Pencil,
    Phone,
    ShieldCheck,
    Store,
    User,
} from "lucide-react";

import {
    getProviderProfile,
    updateOwnerInfo,
    updateProviderProfile,
    uploadProviderAvatar,
    uploadProviderCover,
} from "../../api/ProviderApi";

const DEFAULT_AVATAR =
  "https://placehold.co/200x200/CBD9E6/2F416D?text=OCEAN";

const DEFAULT_COVER =
  "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?q=80&w=1600&auto=format&fit=crop";

export default function ProviderProfile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const [editing, setEditing] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [coverFile, setCoverFile] = useState(null);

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
  });

  const formatProviderType = (type) => {
    if (type === "INDIVIDUAL") return "Cá nhân";
    if (type === "ORGANIZATION") return "Tổ chức";
    return type || "Chưa cập nhật";
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const userId = localStorage.getItem("authId");

        if (!userId) {
          console.error("Không tìm thấy authId trong localStorage");
          return;
        }

        const data = await getProviderProfile(userId);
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
        });
      } catch (error) {
        console.error("Lỗi khi tải hồ sơ nhà cung cấp:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);



  const handleAvatarPreview = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAvatarFile(file);

    setFormData({
      ...formData,
      avatarUrl: URL.createObjectURL(file),
    });
  };

  const handleCoverPreview = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setCoverFile(file);

    setFormData({
      ...formData,
      coverUrl: URL.createObjectURL(file),
    });
  };

  const handleSave = async () => {
    try {
      const userId = localStorage.getItem("authId");

      await updateProviderProfile(userId, {
        shopName: formData.shopName,
        description: formData.description,
        shopPhone: formData.shopPhone,
      });

      await updateOwnerInfo(userId, {
        fullName: formData.fullName,
        email: formData.email,
        phone: formData.ownerPhone,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
      });

      if (avatarFile) {
        await uploadProviderAvatar(userId, avatarFile);
      }

      if (coverFile) {
        await uploadProviderCover(userId, coverFile);
      }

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

  const avatarUrl = getImageUrl(
    formData.avatarUrl || profile.avatarUrl,
    DEFAULT_AVATAR
  );

  const coverUrl = getImageUrl(
    formData.coverUrl || profile.coverUrl,
    DEFAULT_COVER
  );

  const shopPhone = profile.shopPhone || "Chưa cập nhật";
  const description = profile.description || "Chưa có mô tả cửa hàng.";
  const serviceCategory = profile.serviceCategoryName || "Chưa cập nhật";

  return (
    <div className="min-h-screen bg-[#F6F8FB] px-5 py-5">
      <div className="max-w-7xl mx-auto space-y-2">
        <section className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="h-36 relative">
            <img
              src={coverUrl}
              alt="Ảnh bìa"
              className="w-full h-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-black/10 via-black/5 to-black/25" />

            {editing && (
              <label className="absolute right-5 bottom-4 bg-white/95 text-[#2F416D] px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-white shadow-sm cursor-pointer">
                <Image size={16} />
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

          <div className="px-6 py-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-5">
              <div className="relative -mt-12">
                <img
                  src={avatarUrl}
                  alt="Avatar"
                  className="w-24 h-24 rounded-2xl object-cover bg-white border-4 border-white shadow-md"
                />

                {editing && (
                  <label className="absolute -right-2 -bottom-2 bg-[#2F416D] text-white p-2 rounded-full shadow-md cursor-pointer">
                    <Image size={14} />

                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarPreview}
                      className="hidden"
                    />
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
                  <StatusBadge color="green" icon={<CircleCheck size={13} />}>
                    {profile.isOpen ? "Đang hoạt động" : "Tạm đóng"}
                  </StatusBadge>

                  <StatusBadge color="blue" icon={<ShieldCheck size={13} />}>
                    {profile.status === "ACTIVE" ? "Đã xác thực" : profile.status}
                  </StatusBadge>
                </div>
              </div>
            </div>

            <button
              onClick={() => {
                if (editing) {
                  handleSave();
                } else {
                  setEditing(true);
                }
              }}
              className="bg-[#2F416D] text-white px-5 py-2.5 rounded-lg flex items-center gap-2 hover:bg-[#243456] text-sm font-semibold shadow-sm"
            >
              <Pencil size={16} />
              {editing ? "Lưu thay đổi" : "Chỉnh sửa hồ sơ"}
            </button>
          </div>
        </section>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2">
          <Card
            title="Thông tin cửa hàng"
            icon={<Store size={21} />}
            tone="blue"
          >
            <InfoGrid
              label="Tên cửa hàng"
              value={
                editing ? (
                  <InputField
                    value={formData.shopName}
                    onChange={(value) =>
                      setFormData({ ...formData, shopName: value })
                    }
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
                    onChange={(value) =>
                      setFormData({ ...formData, shopPhone: value })
                    }
                  />
                ) : (
                  shopPhone
                )
              }
            />

            {editing ? (
              <div className="mt-4 rounded-xl border border-[#D9E6F8] bg-[#EEF5FF] p-4">
                <p className="text-sm font-semibold mb-2 text-[#2F416D]">
                  Mô tả cửa hàng
                </p>

                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      description: e.target.value,
                    })
                  }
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

          <Card
            title="Thông tin chủ sở hữu"
            icon={<User size={21} />}
            tone="beige"
          >
            <InfoGrid
              label="Họ tên"
              value={
                editing ? (
                  <InputField
                    value={formData.fullName}
                    onChange={(value) =>
                      setFormData({ ...formData, fullName: value })
                    }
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
                    onChange={(value) =>
                      setFormData({ ...formData, email: value })
                    }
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
                    onChange={(value) =>
                      setFormData({ ...formData, ownerPhone: value })
                    }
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
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        dateOfBirth: e.target.value,
                      })
                    }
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
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        gender: e.target.value,
                      })
                    }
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

        <div className="relative overflow-hidden bg-gradient-to-r from-[#EEF7FB] to-[#F7FBFD] text-[#2F416D] rounded-2xl px-6 py-5 flex items-center gap-4 border border-[#CBD9E6]/80 shadow-sm">
          <div className="w-10 h-10 rounded-full border border-[#2F416D]/40 bg-white/60 flex items-center justify-center shrink-0 z-10">
            <Info size={21} />
          </div>

          <div className="z-10">
            <h3 className="font-bold mb-1">Lưu ý</h3>
            <p className="text-sm leading-6">
              Nếu bạn muốn thay đổi thông tin quan trọng như loại nhà cung cấp
              hoặc danh mục dịch vụ, vui lòng liên hệ admin để được hỗ trợ.
            </p>
          </div>

          <div className="absolute right-8 bottom-[-18px] w-40 h-40 rounded-full bg-[#CBD9E6]/35" />
          <div className="absolute right-20 bottom-5 w-20 h-14 rounded-xl bg-white/60 rotate-[-8deg] shadow-sm" />
        </div>
      </div>
    </div>
  );
}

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
    <section
      className={`${current.card} rounded-2xl shadow-sm border ${current.border} p-5`}
    >
      <div className="flex items-center gap-3 text-[#2F416D] mb-5">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${current.iconBox}`}
        >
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
    <div className="grid grid-cols-[145px_1fr] items-center gap-4 px-1 py-2.5 border-b border-[#DDE5EE]/80 last:border-b-0">
      <span className="text-sm text-[#587C8D]">{label}</span>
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
    <div
      className={`mt-4 rounded-xl border ${toneStyle[tone]} p-4 flex gap-3`}
    >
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
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${style[color]}`}
    >
      {icon}
      {children}
    </span>
  );
}
