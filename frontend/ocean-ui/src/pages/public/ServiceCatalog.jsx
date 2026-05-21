import React from "react";

const services = [
  { id: "01", title: "Làm Đẹp Tại Nhà" },
  { id: "02", title: "Chăm Sóc Thú Cưng" },
  { id: "03", title: "Chăm Sóc Nhà Cửa" },
  { id: "04", title: "Sửa Chữa Điện" },
];

export default function ServiceCatalog() {
  return (
    <div className="w-full min-h-screen bg-beige text-navy overflow-x-hidden pb-24 font-sans relative">

      {/* Đốm sáng lớn mờ ở góc nền tạo chiều sâu (Đúng style phối cảnh của ảnh mẫu) */}
      <div className="absolute top-1/3 left-[-10%] w-[500px] h-[500px] bg-sky/20 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute top-1/4 right-[-10%] w-[400px] h-[400px] bg-teal/10 rounded-full blur-[100px] pointer-events-none z-0" />

      {/* HEADER LOGO TRÊN CÙNG */}
      <div className="w-full flex justify-center pt-12 mb-[-16px] relative z-10">
        <div className="flex flex-col items-center gap-1 opacity-75">
          <svg className="w-8 h-8 text-teal" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
        </div>
      </div>

      {/* HERO SECTION */}
      <header className="w-full px-6 pt-12 pb-10 relative z-10">
        <div className="max-w-3xl mx-auto text-center">
          <span className="text-teal/80 font-medium tracking-widest uppercase text-[10px] md:text-[11px] block mb-3">
            Nền tảng dịch vụ tận nơi tiện lợi
          </span>

          <h1 className="text-3xl md:text-[46px] font-extrabold leading-[1.2] tracking-tight text-navy mb-4">
            Mọi dịch vụ bạn cần,
            <br />
            <span className="text-teal font-extrabold">phục vụ tận nhà ngay</span>
          </h1>
        </div>
      </header>

      {/* SERVICES SECTION */}
      <main className="w-full px-6 relative z-10">
        <div className="max-w-[1000px] mx-auto">

          {/* Title Section */}
          <div className="text-center mb-16">
            <span className="text-[11px] text-teal/50 block mb-1 font-semibold tracking-wider">Khám phá ngay</span>
            <h2 className="text-2xl md:text-[28px] font-bold text-navy tracking-tight">
              Danh mục dịch vụ
            </h2>

            <div className="flex items-center justify-center gap-2 mt-3.5 opacity-60">
              <div className="w-16 h-[1px] bg-teal/40"></div>
              <span className="text-[10px] text-teal">✦</span>
              <div className="w-16 h-[1px] bg-teal/40"></div>
            </div>
          </div>

          {/* ================= LAYOUT KHỐI DỊCH VỤ PREMIUM HIGHLIGHT ================= */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 items-stretch">
            {services.map((service) => (
              <div
                key={service.id}
                className="group relative bg-white/90 border border-sky/40 rounded-[28px] p-8 h-36 flex items-center justify-center text-center transition-all duration-500 ease-out shadow-[0_24px_50px_-12px_rgba(47,65,109,0.03)] hover:-translate-y-1.5 hover:border-teal/40 hover:bg-white hover:shadow-[0_32px_64px_-12px_rgba(47,65,109,0.09)] cursor-pointer overflow-hidden"
              >
                {/* Lớp phủ phát sáng mờ hắt từ viền ngoài vào khi hover */}
                <div className="absolute inset-0 border border-transparent group-hover:border-teal/20 rounded-[28px] transition-all duration-500 pointer-events-none" />

                {/* Ánh sáng Gradient nền siêu nhẹ ở góc trên bên phải kích hoạt khi hover */}
                <div className="absolute top-0 right-0 w-24 h-24 bg-sky/20 rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                {/* TIÊU ĐỀ DỊCH VỤ - Chuyển sắc thái từ Navy nhẹ sang đậm cá tính */}
                <h3 className="text-lg md:text-[19px] font-bold tracking-tight text-navy/80 group-hover:text-navy transition-colors duration-300 relative z-10 select-none">
                  {service.title}
                </h3>
              </div>
            ))}
          </div>
          {/* ========================================================================= */}

        </div>
      </main>
    </div>
  );
}