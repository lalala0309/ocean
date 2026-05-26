import React, { useState } from "react";
import { ArrowLeft, Clock, CheckCircle2 } from "lucide-react";
import ComplaintDetail, { GalleryModal, ZoomModal } from "../../components/layouts/public/ComplaintDetail";

const ComplaintManagement = () => {
  const [statusTab, setStatusTab] = useState("Chờ xử lý");
  const [viewId, setViewId] = useState(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryImages, setGalleryImages] = useState([]);
  const [activeZoomImage, setActiveZoomImage] = useState(null);

  const [complaints, setComplaints] = useState([
    {
      id: "KN804",
      customer: "Lê Minh Hoàng",
      provider: "Thẩm Mỹ Viện HouseSpa",
      reason: "Nhân viên đến muộn 45 phút so với lịch hẹn đặt trước và thái độ phục vụ chưa chuyên nghiệp, không xin lỗi khách hàng khi xảy ra sự cố.",
      date: "24/05/2026",
      received: "14:32 • 24/05/2026",
      status: "Chờ xử lý",
      level: "Trung bình",
      orderId: "DH-20260524-881",
      avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&auto=format&fit=crop&q=60",
      providerResponse: null,
      evidence: [
        "https://images.unsplash.com/photo-1508962914676-134849a727f0?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1616012480717-fd9867059ca0?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1576016770956-debb63d90029?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&auto=format&fit=crop&q=80"
      ]
    },
    {
      id: "KN803",
      customer: "Phạm Thúy Vy",
      provider: "Hệ Thống Thú Y PetCare",
      reason: "Sai sót trong hóa đơn dịch vụ cắt tỉa lông, thu thừa 150.000 đồng của khách hàng. Sau khi phản ánh, bên cung cấp chưa có phản hồi hoàn tiền.",
      date: "23/05/2026",
      received: "09:14 • 23/05/2026",
      status: "Đã giải quyết",
      level: "Thấp",
      orderId: "DH-20260523-774",
      avatar: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=80&auto=format&fit=crop&q=60",
      providerResponse: {
        content: "Đã rà soát lại camera và hệ thống POS. Kế toán bên em đã thực hiện chuyển khoản hoàn trả 150.000đ vào tài khoản khách hàng lúc 11:00 ngày 23/05. Chân thành xin lỗi quý khách vì trải nghiệm không đáng có.",
        date: "11:15 • 23/05/2026",
        evidence: [
          "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80",
          "https://images.unsplash.com/photo-1508962914676-134849a727f0?w=800&auto=format&fit=crop&q=80"
        ]
      },
      evidence: ["https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=800&auto=format&fit=crop&q=80"]
    },
    {
      id: "KN802",
      customer: "Nguyễn Văn Hùng",
      provider: "Dịch Vụ Sạch HouseClean",
      reason: "Hư hỏng vật dụng phòng khách (bình hoa gốm sứ trị giá khoảng 800.000 đồng) trong quá trình dọn dẹp. Nhân viên không báo cáo sự cố và chưa có bên nào chịu trách nhiệm bồi thường.",
      date: "22/05/2026",
      received: "17:55 • 22/05/2026",
      status: "Đang xử lý",
      level: "Cao",
      orderId: "DH-20260522-659",
      avatar: "https://images.unsplash.com/photo-1395516853145-a50e9bc47434?w=80&auto=format&fit=crop&q=60",
      providerResponse: {
        content: "Phía đối tác xác nhận có xảy ra va quệt trong lúc vệ sinh. Tuy nhiên, giá trị bình hoa đang được hai bên thương lượng khấu trừ theo khấu hao thực tế. Chúng tôi sẽ cập nhật phương án đền bù muộn nhất vào ngày 26/05.",
        date: "08:30 • 24/05/2026",
        evidence: [
          "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&auto=format&fit=crop&q=80",
          "https://images.unsplash.com/photo-1508962914676-134849a727f0?w=800&auto=format&fit=crop&q=80"
        ]
      },
      evidence: [
        "https://images.unsplash.com/photo-1576016770956-debb63d90029?w=800&auto=format&fit=crop&q=80",
        "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&auto=format&fit=crop&q=80"
      ]
    }
  ]);

  const TABS = ["Chờ xử lý", "Đang xử lý", "Đã giải quyết"];
  const filtered = complaints.filter(c => c.status === statusTab);
  const viewing = viewId ? complaints.find(c => c.id === viewId) : null;

  const handleResolve = (id) => {
    setComplaints(complaints.map(c => c.id === id ? { ...c, status: "Đã giải quyết" } : c));
    setViewId(null);
    setStatusTab("Đã giải quyết");
  };

  const openGallery = (images) => {
    setGalleryImages(images);
    setIsGalleryOpen(true);
  };

  const renderStatusBadge = (status) => {
    switch (status) {
      case "Chờ xử lý":
        return <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"><Clock size={11} /> Chờ xử lý</span>;
      case "Đang xử lý":
        return <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"><Clock size={11} /> Đang xử lý</span>;
      case "Đã giải quyết":
        return <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide"><CheckCircle2 size={11} /> Đã giải quyết</span>;
      default: return null;
    }
  };

  return (
    <div className="w-full bg-white text-navy antialiased font-sans p-4 relative">

      {/* TIÊU ĐỀ */}
      <div className="flex items-center justify-between border-b border-sky/30 pb-3 mb-4">
        <div className="flex items-center gap-2.5">
          {viewing && (
            <button
              onClick={() => setViewId(null)}
              className="p-1 hover:bg-sky/20 text-teal rounded-lg border border-sky/40 cursor-pointer transition-colors"
            >
              <ArrowLeft size={14} strokeWidth={2.5} />
            </button>
          )}
          <div>
            <h1 className="text-sm font-bold text-navy tracking-tight">
              {viewing ? "Chi tiết biên bản sự cố" : "Quản lý khiếu nại"}
            </h1>
            <p className="text-[10px] text-teal/80 mt-0.5">
              {viewing ? "Dữ liệu thẩm định thông tin khiếu nại và minh chứng thực tế" : "Trung tâm tiếp nhận, phân loại và xử lý khiếu nại từ khách hàng"}
            </p>
          </div>
        </div>
      </div>

      {/* DANH SÁCH */}
      {!viewing && (
        <>
          <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => {
              const count = complaints.filter(c => c.status === tab).length;
              const isSelected = statusTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => setStatusTab(tab)}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer ${
                    isSelected
                      ? "bg-[#4A677A] text-white border-[#4A677A] shadow-xs"
                      : "bg-white text-teal/70 hover:text-navy border-sky/20"
                  }`}
                >
                  {tab} ({count})
                </button>
              );
            })}
          </div>

          <div className="w-full border border-sky/40 rounded-xl bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-sky/30 bg-beige/30 text-teal font-semibold text-[11px] tracking-wider select-none">
                    <th className="py-2.5 px-4 w-[12%]">Mã đơn</th>
                    <th className="py-2.5 px-3 w-[28%]">Người gửi</th>
                    <th className="py-2.5 px-3 w-[32%]">Đối tác bị phản ánh</th>
                    <th className="py-2.5 px-3 w-[16%]">Thời gian gửi</th>
                    <th className="py-2.5 px-4 text-right w-[12%]">Hành động</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky/10 text-xs">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-teal/50 font-medium">
                        Không có đơn khiếu nại nào thuộc trạng thái này.
                      </td>
                    </tr>
                  ) : filtered.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => setViewId(item.id)}
                      className="hover:bg-sky/5 text-navy/80 transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4 font-mono text-teal/70 font-semibold">{item.id}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2 max-w-[240px]">
                          <img src={item.avatar} alt={item.customer} className="w-6 h-6 rounded-full object-cover border border-sky/20 bg-white flex-shrink-0" />
                          <span className="font-bold text-navy text-[12px] truncate">{item.customer}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-navy/80 truncate max-w-[280px]">{item.provider}</div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5 font-medium text-navy/60 text-[11px]">
                          <Clock size={11} className="text-teal/40" /> {item.date}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          onClick={(e) => { e.stopPropagation(); setViewId(item.id); }}
                          className="text-[10px] font-bold px-2.5 py-0.5 rounded-md border border-sky/30 bg-white text-teal/80 hover:bg-sky/10 hover:text-navy transition-all cursor-pointer"
                        >
                          Chi tiết
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* CHI TIẾT */}
      {viewing && (
        <ComplaintDetail
          complaint={viewing}
          onBack={() => setViewId(null)}
          onResolve={handleResolve}
          onOpenGallery={openGallery}
          renderStatusBadge={renderStatusBadge}
        />
      )}

      {/* MODALS */}
      <GalleryModal
        images={isGalleryOpen ? galleryImages : []}
        onClose={() => setIsGalleryOpen(false)}
        onZoom={(url) => { setIsGalleryOpen(false); setActiveZoomImage(url); }}
      />
      <ZoomModal
        imageUrl={activeZoomImage}
        onClose={() => setActiveZoomImage(null)}
      />

    </div>
  );
};

export default ComplaintManagement;