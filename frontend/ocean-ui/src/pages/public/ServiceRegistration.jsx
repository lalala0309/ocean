import React, { useEffect, useState } from "react";
import { registerProvider } from "../../api/ProviderApi";
import { getRegistrationCategories } from "../../api/ServiceApi";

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

    identityNumber: "",
    experienceYears: "",
    experienceDescription: "",
    taxCode: "",

    identityFrontFile: null,
    identityBackFile: null,
    certificateFile: null,
    businessLicenseFile: null,
  });

  useEffect(() => {
    const loadServiceCategories = async () => {
      try {
        const data = await getRegistrationCategories();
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
    setShopData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const { name, files } = e.target;
    setShopData((prev) => ({ ...prev, [name]: files?.[0] || null }));
  };

  const validateStepOne = () => {
    if (!shopData.fullName || !shopData.email || !shopData.phone) {
      setMessage("Vui lòng nhập đầy đủ họ tên, email và số điện thoại.");
      return false;
    }

    if (!shopData.dateOfBirth || !shopData.gender) {
      setMessage("Vui lòng nhập ngày sinh và giới tính.");
      return false;
    }

    if (!shopData.password || !shopData.confirmPassword) {
      setMessage("Vui lòng nhập mật khẩu và xác nhận mật khẩu.");
      return false;
    }

    if (shopData.password !== shopData.confirmPassword) {
      setMessage("Mật khẩu xác nhận không khớp.");
      return false;
    }

    setMessage("");
    return true;
  };

  const goToStepTwo = (e) => {
    e.preventDefault();
    if (validateStepOne()) {
      setCurrentStep(2);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSubmitInfo = async (e) => {
    e.preventDefault();

    if (!shopData.providerName || !shopData.shopPhone) {
      setMessage("Vui lòng nhập tên cửa hàng và số điện thoại cơ sở.");
      return;
    }

    if (!shopData.serviceCategoryId) {
      setMessage("Vui lòng chọn lĩnh vực kinh doanh chính.");
      return;
    }

    if (!shopData.identityNumber) {
      setMessage("Vui lòng nhập số CCCD.");
      return;
    }

    if (!shopData.identityFrontFile || !shopData.identityBackFile) {
      setMessage("Vui lòng upload ảnh CCCD mặt trước và mặt sau.");
      return;
    }

    // Nếu người dùng nhập số năm kinh nghiệm thì chỉ kiểm tra không được nhỏ hơn 0
    if (shopData.providerType === "individual" && shopData.experienceYears !== "") {
      if (Number(shopData.experienceYears) < 0) {
        setMessage("Số năm kinh nghiệm không hợp lệ.");
        return;
      }
    }

    if (shopData.providerType === "collective") {
      if (!shopData.taxCode) {
        setMessage("Vui lòng nhập mã số thuế.");
        return;
      }

      if (!shopData.businessLicenseFile) {
        setMessage("Vui lòng upload giấy chứng nhận đăng ký kinh doanh.");
        return;
      }
    }

    try {
      setMessage("");

      const formData = new FormData();

      formData.append("fullName", shopData.fullName);
      formData.append("email", shopData.email);
      formData.append("phone", shopData.phone);
      formData.append("dateOfBirth", shopData.dateOfBirth);
      formData.append("gender", shopData.gender);
      formData.append("password", shopData.password);
      formData.append("confirmPassword", shopData.confirmPassword);

      formData.append("providerName", shopData.providerName);
      formData.append("shopPhone", shopData.shopPhone);
      formData.append("providerType", shopData.providerType);
      formData.append("serviceCategoryId", Number(shopData.serviceCategoryId));

      formData.append("identityNumber", shopData.identityNumber);
      formData.append("identityFront", shopData.identityFrontFile);
      formData.append("identityBack", shopData.identityBackFile);

      if (shopData.providerType === "individual") {
        if (shopData.experienceYears !== "") {
          formData.append("experienceYears", Number(shopData.experienceYears));
        }
        formData.append("experienceDescription", shopData.experienceDescription || "");

        if (shopData.certificateFile) {
          formData.append("certificate", shopData.certificateFile);
        }
      }

      if (shopData.providerType === "collective") {
        formData.append("taxCode", shopData.taxCode);
        formData.append("businessLicense", shopData.businessLicenseFile);
      }

      await registerProvider(formData);
      setMessage("");
      setCurrentStep(3);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("Provider Register Error:", error);
      setMessage(
        error.response?.data?.message ||
          error.response?.data?.error ||
          "Không thể gửi hồ sơ đăng ký. Vui lòng thử lại."
      );
    }
  };

  const StepBadge = ({ step, label }) => {
    const active = currentStep === step;
    const done = currentStep > step;

    return (
      <div className="flex items-center gap-2 bg-white z-10 px-2">
        <span
          className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold transition-all ${
            active || done
              ? "bg-[#17338B] text-white shadow-md shadow-blue-900/10"
              : "border border-gray-200 bg-white text-gray-400"
          }`}
        >
          {done ? "✓" : step}
        </span>
        <span
          className={`text-[12px] font-bold ${
            active ? "text-[#111827]" : done ? "text-[#17338B]" : "text-gray-400"
          }`}
        >
          {label}
        </span>
      </div>
    );
  };

  return (
    <div className="w-full min-h-screen bg-[#F3F4F6] text-[#1F2937] font-sans antialiased pb-24 pt-12 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl p-4 mb-8 shadow-sm border border-gray-100">
          <div className="flex items-center w-full justify-between">
            <StepBadge step={1} label="Thông tin cá nhân" />
            <div className={`flex-1 h-[2px] ${currentStep >= 2 ? "bg-[#17338B]" : "bg-gray-100"}`} />
            <StepBadge step={2} label="Thông tin shop" />
            <div className={`flex-1 h-[2px] ${currentStep >= 3 ? "bg-[#17338B]" : "bg-gray-100"}`} />
            <StepBadge step={3} label="Chờ xét duyệt" />
          </div>
        </div>

        {message && currentStep !== 3 && (
          <div className="max-w-3xl mx-auto mb-5 text-[13px] text-red-600 font-medium bg-red-50/70 px-4 py-2.5 rounded-xl border border-red-100 text-center">
            {message}
          </div>
        )}

        {currentStep === 1 && (
          <form
            onSubmit={goToStepTwo}
            className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-gray-200/50 border border-gray-100 space-y-6"
          >
            <div className="border-b border-gray-100 pb-4">
              <h2 className="text-xl font-bold text-[#111827]">
                Thông tin cá nhân
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Nhập thông tin chủ sở hữu tài khoản đối tác Ocean.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Họ và tên chủ sở hữu" name="fullName" value={shopData.fullName} onChange={handleInputChange} required />
              <Input label="Email liên hệ" name="email" type="email" value={shopData.email} onChange={handleInputChange} required />
              <Input label="SĐT cá nhân" name="phone" type="tel" value={shopData.phone} onChange={handleInputChange} required />
              <Input label="Ngày sinh" name="dateOfBirth" type="date" value={shopData.dateOfBirth} onChange={handleInputChange} required />

              <div>
                <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                  Giới tính <span className="text-red-500">*</span>
                </label>
                <div className="h-[38px] rounded-xl border border-gray-200 flex items-center px-4 gap-6 bg-gray-50/50">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-700">
                    <input type="radio" name="gender" value="Nam" checked={shopData.gender === "Nam"} onChange={handleInputChange} className="accent-[#17338B]" />
                    Nam
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-gray-700">
                    <input type="radio" name="gender" value="Nữ" checked={shopData.gender === "Nữ"} onChange={handleInputChange} className="accent-[#17338B]" />
                    Nữ
                  </label>
                </div>
              </div>

              <div />

              <Input label="Mật khẩu" name="password" type="password" value={shopData.password} onChange={handleInputChange} required />
              <Input label="Xác nhận mật khẩu" name="confirmPassword" type="password" value={shopData.confirmPassword} onChange={handleInputChange} required />
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-end">
              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-900/10"
              >
                Tiếp tục →
              </button>
            </div>
          </form>
        )}

        {currentStep === 2 && (
          <form
            onSubmit={handleSubmitInfo}
            className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-gray-200/50 border border-gray-100 space-y-6"
          >
            <div className="border-b border-gray-100 pb-4">
              <h2 className="text-xl font-bold text-[#111827]">
                Thông tin nhà cung cấp dịch vụ
              </h2>
              <p className="text-xs text-gray-400 mt-1">
                Nhập thông tin kinh doanh và hồ sơ xác minh để admin xét duyệt.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Hàng 1 */}
              <Input label="Tên thương hiệu / Cửa hàng" name="providerName" value={shopData.providerName} onChange={handleInputChange} required />
              <Input label="Số điện thoại cơ sở kinh doanh" name="shopPhone" type="tel" value={shopData.shopPhone} onChange={handleInputChange} required />

              {/* Hàng 2 */}
              <div>
                <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                  Hình thức tổ chức vận hành <span className="text-red-500">*</span>
                </label>
                <select
                  name="providerType"
                  value={shopData.providerType}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50"
                >
                  <option value="individual">Cá nhân tự do</option>
                  <option value="collective">Cửa tiệm / Công ty / Tổ chức</option>
                </select>
              </div>

              <div>
                <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                  Lĩnh vực kinh doanh chính <span className="text-red-500">*</span>
                </label>
                <select
                  name="serviceCategoryId"
                  value={shopData.serviceCategoryId}
                  onChange={handleInputChange}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50"
                >
                  <option value="">-- Chọn lĩnh vực --</option>
                  {serviceCategories.map((item) => (
                    <option key={item.categoryId} value={item.categoryId}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hàng 3: CCCD và Số năm kinh nghiệm (Không bắt buộc) / Mã số thuế */}
              <Input 
                label={shopData.providerType === "collective" ? "CCCD người đại diện" : "Số CCCD"} 
                name="identityNumber" 
                value={shopData.identityNumber} 
                onChange={handleInputChange} 
                required 
              />

              {shopData.providerType === "individual" && (
                <Input 
                  label="Số năm kinh nghiệm" 
                  name="experienceYears" 
                  type="number" 
                  value={shopData.experienceYears} 
                  onChange={handleInputChange} 
                  required={false} 
                />
              )}

              {shopData.providerType === "collective" && (
                <Input label="Mã số thuế" name="taxCode" value={shopData.taxCode} onChange={handleInputChange} required />
              )}

              {/* Hàng 4: 2 Ô Upload CCCD song song */}
              <FileInput 
                label="Ảnh CCCD mặt trước" 
                name="identityFrontFile" 
                file={shopData.identityFrontFile} 
                onChange={handleFileChange} 
                required 
              />
              <FileInput 
                label="Ảnh CCCD mặt sau" 
                name="identityBackFile" 
                file={shopData.identityBackFile} 
                onChange={handleFileChange} 
                required 
              />

              {/* Hàng 5: Ô Mô tả kinh nghiệm và Ô Upload bằng cấp nằm sóng đôi 2 bên */}
              {shopData.providerType === "individual" && (
                <>
                  <div>
                    <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
                      Mô tả kinh nghiệm
                    </label>
                    <textarea
                      name="experienceDescription"
                      value={shopData.experienceDescription}
                      onChange={handleInputChange}
                      placeholder="Ví dụ: Có 5 năm kinh nghiệm làm nail, chăm sóc móng..."
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 h-32 resize-none transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
                    />
                  </div>

                  <FileInput 
                    label="Chứng chỉ / Bằng cấp (nếu có)" 
                    name="certificateFile" 
                    file={shopData.certificateFile} 
                    onChange={handleFileChange} 
                  />
                </>
              )}

              {shopData.providerType === "collective" && (
                <FileInput 
                  label="Giấy chứng nhận đăng ký kinh doanh" 
                  name="businessLicenseFile" 
                  file={shopData.businessLicenseFile} 
                  onChange={handleFileChange} 
                  required 
                />
              )}
            </div>

            <div className="pt-4 border-t border-gray-100 flex justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="px-5 py-2.5 bg-gray-100 text-gray-700 font-semibold text-xs uppercase tracking-wider rounded-xl"
              >
                ← Quay lại
              </button>

              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-[#17338B] to-[#0F2466] text-white font-semibold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-blue-900/10"
              >
                Gửi hồ sơ xét duyệt →
              </button>
            </div>
          </form>
        )}

        {currentStep === 3 && (
          <div className="max-w-md mx-auto bg-white rounded-3xl p-8 text-center shadow-xl border border-gray-100 space-y-5">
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
          </div>
        )}
      </div>
    </div>
  );
}

function Input({ label, name, value, onChange, type = "text", required = false }) {
  return (
    <div>
      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <input
        type={type}
        required={required}
        name={name}
        value={value}
        onChange={onChange}
        className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs font-medium outline-none bg-gray-50/50 transition-all focus:border-[#17338B] focus:bg-white focus:ring-4 focus:ring-[#17338b]/5"
      />
    </div>
  );
}

function FileInput({ label, name, file, onChange, required = false }) {
  const [preview, setPreview] = useState(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }

    if (file.type.startsWith("image/")) {
      const objectUrl = URL.createObjectURL(file);
      setPreview(objectUrl);

      return () => URL.revokeObjectURL(objectUrl);
    } else {
      setPreview(null);
    }
  }, [file]);

  const handleRemove = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onChange({ target: { name, files: null } });
  };

  return (
    <div>
      <label className="text-[12px] font-medium text-gray-700 block mb-1.5">
        {label} {required && <span className="text-red-500">*</span>}
      </label>

      <div className="relative group">
        {!file ? (
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-200 rounded-xl cursor-pointer bg-gray-50/50 hover:bg-gray-100/50 hover:border-[#17338B] transition-all">
            <div className="flex flex-col items-center justify-center pt-5 pb-6">
              <svg className="w-6 h-6 mb-1.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p className="text-[11px] text-gray-500 font-medium">Tải lên hoặc kéo thả tệp</p>
              <p className="text-[10px] text-gray-400 mt-0.5">PNG, JPG, PDF (tối đa 5MB)</p>
            </div>
            <input
              type="file"
              required={required}
              name={name}
              accept="image/*,.pdf"
              onChange={onChange}
              className="hidden"
            />
          </label>
        ) : (
          <div className="relative w-full h-32 rounded-xl border border-gray-200 bg-gray-50 overflow-hidden flex items-center justify-center p-2">
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-full h-full object-cover rounded-lg"
              />
            ) : (
              <div className="flex items-center gap-2 text-xs font-medium text-gray-600 px-3 py-2 bg-white rounded-lg border border-gray-100 shadow-sm max-w-full">
                <svg className="w-5 h-5 text-red-500 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z" />
                </svg>
                <span className="truncate">{file.name}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleRemove}
              className="absolute top-2 right-2 w-7 h-7 bg-black/60 hover:bg-black/80 text-white rounded-full flex items-center justify-center text-xs transition-colors shadow-md z-10"
              title="Xóa tệp"
            >
              ✕
            </button>
          </div>
        )}
      </div>
    </div>
  );
}