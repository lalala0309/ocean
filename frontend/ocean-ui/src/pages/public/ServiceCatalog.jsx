import React, { useEffect, useState } from "react";
import { getServiceCategories } from "../../api/ServiceApi";

export default function ServiceCatalog() {
  const [currentPage, setCurrentPage] = useState(0);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);

  const itemsPerPage = 3;
  const totalPages = Math.ceil(services.length / itemsPerPage);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getServiceCategories();

        const activeParentCategories = data.filter(
          (item) => item.parentId === null && item.isActive === true
        );

        setServices(activeParentCategories);
      } catch (error) {
        console.error("Lỗi tải danh mục dịch vụ:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return (
    <div className="w-full min-h-screen bg-beige text-navy overflow-x-hidden pb-24 font-sans relative">
      <div className="absolute top-1/4 left-[-10%] w-[500px] h-[500px] bg-sky/20 rounded-full blur-[120px] pointer-events-none z-0" />
      <div className="absolute top-1/3 right-[-10%] w-[400px] h-[400px] bg-teal/10 rounded-full blur-[100px] pointer-events-none z-0" />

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

          <p className="text-xs md:text-[14.5px] text-teal/70 max-w-2xl mx-auto leading-relaxed font-medium">
            Đặt lịch nhanh chóng, minh bạch và an toàn. Đội ngũ chuyên gia lành nghề luôn sẵn sàng hỗ trợ cuộc sống của bạn tiện nghi hơn.
          </p>
        </div>
      </header>

      {/* SERVICES SECTION */}
      <main className="w-full px-6 relative z-10">
        <div className="max-w-[1000px] mx-auto">

          {/* Title Section */}
          <div className="text-center mb-7">
            <span className="text-[11px] text-teal/50 block mb-1 font-semibold tracking-wider">Khám phá ngay</span>
            <h2 className="text-2xl md:text-[28px] font-bold text-navy tracking-tight">
              Danh mục dịch vụ
            </h2>

            {loading && (
              <p className="text-center text-teal/70 text-sm">
                Đang tải danh mục dịch vụ...
              </p>
            )}

            <div className="flex items-center justify-center gap-2 mt-3.5 opacity-60">
              <div className="w-16 h-[1px] bg-teal/40"></div>
              <span className="text-[10px] text-teal">✦</span>
              <div className="w-16 h-[1px] bg-teal/40"></div>
            </div>
          </div>

          {/* ================= KHU VỰC KHỐI DỊCH VỤ ================= */}
          <div className="relative group/container px-2">

            {/* NÚT PREV */}
            <button
              onClick={() => setCurrentPage((prev) => Math.max(0, prev - 1))}
              disabled={currentPage === 0}
              className={`absolute left-[-24px] top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border bg-white/90 backdrop-blur-sm flex items-center justify-center z-20 shadow-[0_8px_24px_rgba(47,65,109,0.08)] transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) md:opacity-0 md:-translate-x-4 group-hover/container:opacity-100 group-hover/container:translate-x-0 ${currentPage === 0
                ? "border-sky/10 text-navy/20 cursor-not-allowed !opacity-0 pointer-events-none"
                : "border-sky/50 text-navy hover:border-teal hover:text-teal hover:scale-110 hover:bg-white"
                }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>

            {/* KHUNG VIEWPORT BAO BỌC (ẨN PHẦN THỪA) */}
            <div className="w-full overflow-hidden py-4 px-1">
              {/* THANH TRƯỢT DÀI */}
              <div
                className="flex transition-transform duration-700 cubic-bezier(0.25, 1, 0.5, 1)"
                style={{
                  transform: `translateX(-${currentPage * 100}%)`
                }}
              >
                {services.map((service) => (
                  <div
                    key={service.categoryId}
                    className="w-full sm:w-1/3 flex-shrink-0 px-3"
                  >

                    <div className="group/card relative bg-white/80 backdrop-blur-md border border-sky/30 rounded-[32px] p-8 h-52 flex flex-col justify-center transition-all duration-500 ease-out shadow-[0_20px_48px_-12px_rgba(47,65,109,0.04)] hover:-translate-y-2 hover:border-teal/40 hover:bg-white hover:shadow-[0_32px_64px_-16px_rgba(47,65,109,0.12)] cursor-pointer overflow-hidden">


                      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-sky/20 via-transparent to-transparent opacity-0 group-hover/card:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      <div className="absolute inset-0 border border-transparent group-hover/card:border-teal/10 rounded-[32px] transition-all duration-500 pointer-events-none" />

                      {/* TIÊU ĐỀ DỊCH VỤ */}
                      <h3 className="text-[18px] font-black tracking-tight text-navy/90 text-center mb-3.5 transition-colors duration-300 group-hover/card:text-teal relative z-10 select-none">
                        {service.name}
                      </h3>

                      {/* ĐOẠN GIỚI THIỆU  */}
                      <p className="text-teal/80 text-center leading-relaxed text-[13.5px] font-medium relative z-10 select-none px-2 opacity-90 group-hover/card:opacity-100 transition-opacity duration-300">
                        {service.description || "Thông tin mô tả dịch vụ đang được cập nhật."}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* NÚT NEXT */}
            <button
              onClick={() => setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))}
              disabled={currentPage >= totalPages - 1}
              className={`absolute right-[-24px] top-1/2 -translate-y-1/2 w-12 h-12 rounded-full border bg-white/90 backdrop-blur-sm flex items-center justify-center z-20 shadow-[0_8px_24px_rgba(47,65,109,0.08)] transition-all duration-500 cubic-bezier(0.16, 1, 0.3, 1) md:opacity-0 md:translate-x-4 group-hover/container:opacity-100 group-hover/container:translate-x-0 ${currentPage >= totalPages - 1
                ? "border-sky/10 text-navy/20 cursor-not-allowed !opacity-0 pointer-events-none"
                : "border-sky/50 text-navy hover:border-teal hover:text-teal hover:scale-110 hover:bg-white"
                }`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>

          </div>

        </div>
      </main>
    </div>
  );
}