import React, { useState, useEffect } from "react";
import { registerProvider } from "../../api/ProviderApi";
import { getServiceCategories } from "../../api/ServiceApi";

export default function OwnerShopSetup() {
  const [currentStep, setCurrentStep] = useState(1);
  const [message, setMessage] = useState("");
  const [serviceCategories, setServiceCategories] = useState([]);

  const [shopData, setShopData] = useState({
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    password: "",
    confirmPassword: "",
    providerName: "",
    shopPhone: "",
    providerType: "individual",
    serviceCategoryId: "",
  });

  useEffect(() => {
    const loadServiceCategories = async () => {
      try {
        const data = await getServiceCategories();
        setServiceCategories(data);
      } catch (error) {
        console.error("Load service categories error:", error);
        setMessage("Không thể tải danh sách lĩnh vực dịch vụ.");
      }
    };

    loadServiceCategories();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShopData({ ...shopData, [name]: value });
  };

  const handleSubmitInfo = async (e) => {
    e.preventDefault();

    if (shopData.password !== shopData.confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp. Vui lòng kiểm tra lại.");
      return;
    }

    if (!shopData.serviceCategoryId) {
      setMessage("Vui lòng chọn lĩnh vực kinh doanh chính.");
      return;
    }

    try {
      setMessage("");

      const payload = {
        ...shopData,
        serviceCategoryId: Number(shopData.serviceCategoryId),
      };

      const result = await registerProvider(payload);

      setMessage(
        result.message || "Gửi hồ sơ thành công. Hồ sơ đang chờ xét duyệt."
      );
      setCurrentStep(2);
    } catch (error) {
      console.error("Provider Register Error:", error);

      setMessage(
        error.response?.data?.message ||
          "Không thể gửi hồ sơ đăng ký. Vui lòng thử lại."
      );
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#F3F4F6] text-[#1F2937] font-sans antialiased pb-24 pt-12 px-4">
      <div className="max-w-4xl mx-auto">
        {/* ================= THANH TIẾN TRÌNH 2 BƯỚC ================= */}
        <div className="max-w-md mx-auto bg-white rounded-2xl p-4 mb-8 flex items-center justify-between shadow-sm border border-gray-100">
          <div className="flex items-center w-full justify-between px-2 relative text-[12px] font-semibold text-gray-400">
            <div className="flex items-center gap-2 bg-white z-10 pr-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] transition-all ${
                  currentStep >= 1
                    ? "bg-[#17338B] text-white shadow-md shadow-blue-900/10"
                    : "border border-gray-200"
                }`}
              >
                {currentStep > 1 ? "✓" : "1"}
              </span>
              <span
                className={
                  currentStep === 1 ? "text-[#111827] font-bold" : ""
                }
              >
                Thông tin
              </span>
            </div>

            <div
              className={`flex-1 h-[2px] transition-all ${
                currentStep >= 2 ? "bg-[#17338B]" : "bg-gray-100"
              }`}
            />

            <div className="flex items-center gap-2 bg-white z-10 pl-2">
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] transition-all ${
                  currentStep >= 2
                    ? "bg-[#17338B] text-white shadow-md shadow-blue-900/20"
                    : "border border-gray-200 bg-white text-gray-400"
                }`}
              >
                {currentStep >= 2 ? "✓" : "2"}
              </span>
              <span
                className={
                  currentStep === 2 ? "text-[#111827] font-bold" : ""
                }
              >
                Chờ xét duyệt
              </span>
            </div>
          </div>
        </div>

        {/* ================= GIAI ĐOẠN 1: ĐIỀN THÔNG TIN ================= */}
        {currentStep === 1 && (
          <form
            onSubmit={handleSubmitInfo}
            className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-gray-200/50 border border-gray-100 space-y-6"
          >
            <div className="text-center md:text-left border-b border-gray-100 pb-4">
              <h2 className="text-xl font-bold text-[#111827]">
                Thiết lập tài khoản đối tác
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Cung cấp thông tin chủ sở hữu và cửa hàng để kích hoạt kinh
                doanh trên hệ thống Ocean.
              </p>
            </div>

            {message && (
              <div className="text-[13px] text-red-600 font-medium bg-red-50/70 px-4 py-2.5 rounded-xl border border-red-100 animate-pulse text-center">
                {message}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10">
              <div className="space-y-4">
                <div className="border-l-4 border-[#17338B] pl-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Phần 01
                  </h3>
                  <h4 className="text-sm font-bold text-[#111827]">
                    Thông tin chủ sở hữu
                  </h4>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Họ và tên chủ sở hữu{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      name="fullName"
                      value={shopData.fullName}
                      onChange={handleInputChange}
                      placeholder="Nhập họ tên đầy đủ"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        Email liên hệ <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="email"
                        required
                        name="email"
                        value={shopData.email}
                        onChange={handleInputChange}
                        placeholder="example@gmail.com"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                      />
                    </div>

                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        SĐT cá nhân <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        name="phone"
                        value={shopData.phone}
                        onChange={handleInputChange}
                        placeholder="090xxxxxxx"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        Ngày sinh <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="date"
                        required
                        name="dateOfBirth"
                        value={shopData.dateOfBirth}
                        onChange={handleInputChange}
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 text-gray-500 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                      />
                    </div>

                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        Giới tính <span className="text-red-500">*</span>
                      </label>
                      <div className="h-[34px] rounded-xl border border-gray-200 flex items-center px-4 gap-6 bg-gray-50/50">
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-700">
                          <input
                            type="radio"
                            required
                            name="gender"
                            value="Nam"
                            checked={shopData.gender === "Nam"}
                            onChange={handleInputChange}
                            className="accent-[#17338B] w-3.5 h-3.5"
                          />
                          Nam
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-700">
                          <input
                            type="radio"
                            name="gender"
                            value="Nữ"
                            checked={shopData.gender === "Nữ"}
                            onChange={handleInputChange}
                            className="accent-[#17338B] w-3.5 h-3.5"
                          />
                          Nữ
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        Mật khẩu <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        required
                        name="password"
                        value={shopData.password}
                        onChange={handleInputChange}
                        placeholder="Nhập mật khẩu"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                      />
                    </div>

                    <div>
                      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                        Xác nhận mật khẩu{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="password"
                        required
                        name="confirmPassword"
                        value={shopData.confirmPassword}
                        onChange={handleInputChange}
                        placeholder="Nhập lại mật khẩu"
                        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="border-l-4 border-[#17338B] pl-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                    Phần 02
                  </h3>
                  <h4 className="text-sm font-bold text-[#111827]">
                    Thông tin nhà cung cấp
                  </h4>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Tên thương hiệu / Cửa hàng{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      name="providerName"
                      value={shopData.providerName}
                      onChange={handleInputChange}
                      placeholder="Ví dụ: Ocean Beauty & Spa"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Số điện thoại cơ sở kinh doanh{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      required
                      name="shopPhone"
                      value={shopData.shopPhone}
                      onChange={handleInputChange}
                      placeholder="Hotline cửa hàng"
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    />
                  </div>

                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Hình thức tổ chức vận hành{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="providerType"
                      value={shopData.providerType}
                      onChange={handleInputChange}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 text-gray-800 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    >
                      <option value="individual">
                        Hộ kinh doanh cá thể / Cá nhân tự do
                      </option>
                      <option value="collective">
                        Công ty / Doanh nghiệp / Tổ chức
                      </option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Lĩnh vực / Dịch vụ kinh doanh chính{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="serviceCategoryId"
                      value={shopData.serviceCategoryId}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 text-gray-800 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    >
                      <option value="">-- Chọn lĩnh vực kinh doanh --</option>

                      {serviceCategories.map((item) => (
                        <option key={item.categoryId} value={item.categoryId}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-[#17338B] to-[#0F2466] hover:from-[#2143A4] hover:to-[#17338B] text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition-all duration-300 shadow-lg shadow-blue-900/10 hover:shadow-xl hover:shadow-blue-900/20 transform hover:-translate-y-0.5"
              >
                Gửi hồ sơ xét duyệt →
              </button>
            </div>
          </form>
        )}

        {/* ================= GIAI ĐOẠN 2: CHỜ XÉT DUYỆT ================= */}
        {currentStep === 2 && (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 text-center shadow-xl border border-gray-100 space-y-5 animate-fadeIn">
            <div className="w-20 h-20 rounded-full bg-blue-50 flex items-center justify-center mx-auto">
              <div className="w-14 h-14 rounded-full bg-[#2563EB] text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
                <span className="text-3xl font-bold">✓</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <h2 className="text-base font-bold text-[#111827] uppercase tracking-wide">
                Gửi hồ sơ thành công
              </h2>
              <p className="text-[12px] text-gray-500 max-w-xs mx-auto leading-relaxed">
                Hồ sơ đăng ký nhà cung cấp của bạn đã được gửi thành công.
                Vui lòng chờ quản trị viên xét duyệt. Kết quả sẽ được gửi về
                email đã đăng ký.
              </p>
            </div>

            {/* {message && (
              <div className="text-[12px] text-green-700 font-medium bg-green-50 px-4 py-2.5 rounded-xl border border-green-100">
                {message}
              </div>
            )} */}
          </div>
        )}
      </div>
    </div>
  );
}