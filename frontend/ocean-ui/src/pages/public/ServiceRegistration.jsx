import React, { useState } from "react";

export default function OwnerShopSetup() {
  // 1: Điền thông tin, 2: Chờ xét duyệt, 3: Duyệt xong hoàn tất
  const [currentStep, setCurrentStep] = useState(1);
  const [shopData, setShopData] = useState({
    providerName: "",
    phone: "",
    providerType: "individual",
    hasFixedAddress: "no",
    province: "",
    district: "",
    ward: "",
    detailAddress: "",
    serviceType: "beauty"
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setShopData({ ...shopData, [name]: value });
  };

  const handleSubmitInfo = (e) => {
    e.preventDefault();
    setCurrentStep(2);
  };

  return (
    <div className="w-full min-h-screen bg-beige text-navy font-sans pb-32 pt-16 px-6">
      <div className="max-w-2xl mx-auto">
        
        {/* ================= THANH BIỂU TƯỢNG TRẠNG THÁI (STATUS TRACKER) ================= */}
        <div className="w-full bg-white border border-sky/70 rounded-2xl p-5 mb-10 flex items-center justify-between shadow-sm">
          <div className="flex items-center w-full justify-between px-4 relative">
            
            {/* Bước 1 */}
            <div className="flex items-center gap-2.5 z-10 bg-white pr-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all ${
                currentStep >= 1 ? "bg-navy text-white border-navy" : "bg-white text-teal border-sky"
              }`}>
                {currentStep > 1 ? "✓" : "01"}
              </div>
              <span className={`text-xs font-bold uppercase tracking-wider ${currentStep === 1 ? "text-navy" : "text-teal/60"}`}>Thông tin</span>
            </div>

            {/* Đường nối 1-2 */}
            <div className={`flex-1 h-[2px] mx-2 ${currentStep >= 2 ? "bg-navy" : "bg-sky/50"}`} />

            {/* Bước 2 */}
            <div className="flex items-center gap-2.5 z-10 bg-white px-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all ${
                currentStep >= 2 ? "bg-navy text-white border-navy" : "bg-white text-teal border-sky"
              }`}>
                {currentStep > 2 ? "✓" : "02"}
              </div>
              <span className={`text-xs font-bold uppercase tracking-wider ${currentStep === 2 ? "text-navy" : "text-teal/60"}`}>Chờ duyệt</span>
            </div>

            {/* Đường nối 2-3 */}
            <div className={`flex-1 h-[2px] mx-2 ${currentStep === 3 ? "bg-navy" : "bg-sky/50"}`} />

            {/* Bước 3 */}
            <div className="flex items-center gap-2.5 z-10 bg-white pl-4">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs border transition-all ${
                currentStep === 3 ? "bg-navy text-white border-navy" : "bg-white text-teal border-sky"
              }`}>
                03
              </div>
              <span className={`text-xs font-bold uppercase tracking-wider ${currentStep === 3 ? "text-navy" : "text-teal/60"}`}>Hoàn tất</span>
            </div>

          </div>
        </div>

        {/* ================= GIAI ĐOẠN 1: ĐIỀN THÔNG TIN CỬA HÀNG ================= */}
        {currentStep === 1 && (
          <div className="bg-white border border-sky/60 rounded-2xl p-8 shadow-sm">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-navy">Thông tin cửa hàng</h2>
              <p className="text-xs text-teal mt-1">Vui lòng cung cấp các thông tin cơ bản để thiết lập không gian kinh doanh.</p>
            </div>

            <form onSubmit={handleSubmitInfo} className="space-y-5">
              
              {/* Tên cửa hàng & Số điện thoại */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-navy uppercase tracking-wide block mb-1.5">Tên cửa hàng *</label>
                  <input 
                    type="text" required name="providerName" value={shopData.providerName} onChange={handleInputChange} 
                    placeholder="Ví dụ: Homie Spa & Wellness" 
                    className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-medium outline-none focus:border-navy focus:ring-1 focus:ring-navy bg-white text-navy transition-all" 
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-navy uppercase tracking-wide block mb-1.5">Số điện thoại cố định *</label>
                  <input 
                    type="tel" required name="phone" value={shopData.phone} onChange={handleInputChange} 
                    placeholder="Ví dụ: 0901234567" 
                    className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-medium outline-none focus:border-navy focus:ring-1 focus:ring-navy bg-white text-navy transition-all" 
                  />
                </div>
              </div>

              {/* Hình thức vận hành & Loại dịch vụ */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] font-bold text-navy uppercase tracking-wide block mb-1.5">Hình thức vận hành *</label>
                  <select name="providerType" value={shopData.providerType} onChange={handleInputChange} className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-semibold outline-none bg-white text-navy focus:border-navy">
                    <option value="individual">Cá nhân</option>
                    <option value="collective">Tập thể / Tổ chức</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-bold text-navy uppercase tracking-wide block mb-1.5">Loại dịch vụ kinh doanh *</label>
                  <select name="serviceType" value={shopData.serviceType} onChange={handleInputChange} className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-semibold outline-none bg-white text-navy focus:border-navy">
                    <option value="beauty">Dịch vụ Làm đẹp (Nails, Spa, Makeup)</option>
                    <option value="pet">Dịch vụ Thú cưng (Tắm rửa, Cắt tỉa)</option>
                    <option value="home">Dịch vụ Nhà cửa (Dọn dẹp, Sửa điện lạnh)</option>
                    <option value="repair">Dịch vụ Sửa chữa gia đình</option>
                  </select>
                </div>
              </div>

              {/* Lựa chọn Địa chỉ cố định */}
              <div>
                <label className="text-[11px] font-bold text-navy uppercase tracking-wide block mb-1.5">Cơ sở có địa chỉ cố định không? *</label>
                <select name="hasFixedAddress" value={shopData.hasFixedAddress} onChange={handleInputChange} className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-semibold outline-none bg-white text-navy focus:border-navy">
                  <option value="no">Không (Phục vụ lưu động tận nơi)</option>
                  <option value="yes">Có địa chỉ cửa hàng / văn phòng cố định</option>
                </select>
              </div>

              {/* KHU VỰC ĐỊA CHỈ PHÂN CẤP ĐỘNG */}
              {shopData.hasFixedAddress === "yes" && (
                <div className="space-y-4 border-l-2 border-sky pl-4 pt-1 transition-all">
                  
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[10px] font-bold text-teal uppercase block mb-1">Tỉnh / Thành phố *</label>
                      <select required name="province" value={shopData.province} onChange={handleInputChange} className="w-full px-3 py-2 rounded-xl border border-sky text-xs font-semibold outline-none bg-sky/20 text-navy focus:border-navy focus:bg-white">
                        <option value="">-- Chọn Tỉnh/TP --</option>
                        <option value="hanoi">Thành phố Hà Nội</option>
                        <option value="hcm">Thành phố Hồ Chí Minh</option>
                        <option value="danang">Thành phố Đà Nẵng</option>
                        <option value="cantho">Thành phố Cần Thơ</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-teal uppercase block mb-1">Quận / Huyện *</label>
                      <select required name="district" value={shopData.district} onChange={handleInputChange} className="w-full px-3 py-2 rounded-xl border border-sky text-xs font-semibold outline-none bg-sky/20 text-navy focus:border-navy focus:bg-white">
                        <option value="">-- Chọn Quận/Huyện --</option>
                        <option value="dist_1">Quận 1</option>
                        <option value="dist_3">Quận 3</option>
                        <option value="dist_tb">Quận Tân Bình</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-teal uppercase block mb-1">Phường / Xã *</label>
                      <select required name="ward" value={shopData.ward} onChange={handleInputChange} className="w-full px-3 py-2 rounded-xl border border-sky text-xs font-semibold outline-none bg-sky/20 text-navy focus:border-navy focus:bg-white">
                        <option value="">-- Chọn Phường/Xã --</option>
                        <option value="ward_01">Phường 1</option>
                        <option value="ward_02">Phường 2</option>
                        <option value="ward_bnghe">Phường Bến Nghé</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-teal uppercase block mb-1">Địa chỉ cụ thể (Số nhà, Tên đường) *</label>
                    <input 
                      type="text" required name="detailAddress" value={shopData.detailAddress} onChange={handleInputChange} 
                      placeholder="Ví dụ: 123 Nguyễn Du" 
                      className="w-full px-4 py-2.5 rounded-xl border border-sky text-sm font-medium outline-none bg-white focus:border-navy transition-colors" 
                    />
                  </div>

                </div>
              )}

              {/* Nút gửi form */}
              <div className="pt-3">
                <button type="submit" className="w-full py-3.5 bg-navy hover:bg-navy/90 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm">
                  Gửi thông tin xét duyệt →
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ================= GIAI ĐOẠN 2: CHỜ XÉT DUYỆT ================= */}
        {currentStep === 2 && (
          <div className="bg-white border border-sky/60 rounded-2xl p-12 text-center shadow-sm space-y-6">
            <div className="w-10 h-10 border-2 border-sky border-t-navy rounded-full mx-auto animate-spin" />
            
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-navy uppercase">Hồ sơ đang chờ duyệt</h2>
              <p className="text-xs text-teal max-w-sm mx-auto leading-relaxed">
                Hệ thống đang kiểm tra tính xác thực của thông tin cửa hàng. Thời gian phê duyệt tự động từ 12 - 24 giờ làm việc.
              </p>
            </div>

            <div className="pt-4 border-t border-sky/40">
              <button type="button" onClick={() => setCurrentStep(3)} className="px-5 py-2 border border-navy text-navy rounded-lg font-bold text-[11px] hover:bg-navy hover:text-white transition-all">
                [Giả lập] Phê duyệt thành công
              </button>
            </div>
          </div>
        )}

        {/* ================= GIAI ĐOẠN 3: DUYỆT XONG HOÀN TẤT ================= */}
        {currentStep === 3 && (
          <div className="bg-white border border-sky/60 rounded-2xl p-12 text-center shadow-sm space-y-6">
            <div className="w-12 h-12 bg-sky/30 text-navy rounded-full flex items-center justify-center text-lg mx-auto border border-sky">
              ✓
            </div>

            <div className="space-y-1.5">
              <h2 className="text-xl font-bold tracking-tight text-navy uppercase">Hoàn tất thiết lập!</h2>
              <p className="text-xs text-teal max-w-sm mx-auto leading-relaxed">
                Cửa hàng của bạn đã được kiểm duyệt thành công và hiển thị trực tiếp trên danh mục dịch vụ của hệ thống.
              </p>
            </div>

            <div className="pt-2">
              <button type="button" onClick={() => alert("Điều hướng tới Dashboard...")} className="px-6 py-2.5 bg-navy hover:bg-navy/90 text-white font-bold text-xs uppercase tracking-wider rounded-xl transition-colors shadow-sm">
                Truy cập trang quản trị ngay
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}