import React, { useState } from 'react';
import {
    Trash2,
    ShoppingBag,
    Store,
    Clock,
    CalendarCheck,
    Sparkles,
    ChevronRight,
    Calendar,
    X,
    CheckCircle,
    MapPin,
    MessageSquare,
    Tag
} from 'lucide-react';

// Dữ liệu mẫu mở rộng: 6 Nhà cung cấp & 9 Gói dịch vụ dịch vụ để kích hoạt thanh cuộn
const initialFavorites = [
    {
        providerId: 'p1',
        providerName: 'Minh Anh Nail & Spa',
        role: 'Chuyên viên Nail tại nhà',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=faces',
        services: [
            {
                id: 's1',
                title: 'Combo Cắt Tóc & Gội Đầu Thảo Dược',
                type: 'LÀM TÓC',
                price: 350000,
                duration: '90 phút',
                desc: 'Phục vụ tận nhà với đầy đủ trang thiết bị gội sấy di động.',
                image: 'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=300&h=200&fit=crop'
            },
            {
                id: 's2',
                title: 'Sơn Gel Đính Đá Nghệ Thuật',
                type: 'NAIL',
                price: 200000,
                duration: '60 phút',
                desc: 'Sơn gel thương hiệu Hàn Quốc, kèm đắp đá theo yêu cầu.',
                image: 'https://images.unsplash.com/photo-1604654894610-df4906b197ae?w=300&h=200&fit=crop'
            }
        ]
    },
    {
        providerId: 'p2',
        providerName: 'Cô Hoa HomeCare',
        role: 'Dịch vụ dọn dẹp & Giúp việc',
        avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&h=100&fit=crop&crop=faces',
        services: [
            {
                id: 's3',
                title: 'Tổng Vệ Sinh Nhà Cửa Định Kỳ',
                type: 'DỌN DẸP',
                price: 450000,
                duration: '3 giờ',
                desc: 'Lau chùi bụi bẩn, hút bụi sàn nhà, vệ sinh toilet và bếp.',
                image: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=300&h=200&fit=crop'
            },
            {
                id: 's4',
                title: 'Nấu Ăn Mâm Cơm Gia Đình (3 món)',
                type: 'NẤU ĂN',
                price: 250000,
                duration: '2 giờ',
                desc: 'Đi chợ và chế biến theo khẩu vị riêng của gia đình.',
                image: 'https://images.unsplash.com/photo-1547592180-85f173990554?w=300&h=200&fit=crop'
            }
        ]
    },
    {
        providerId: 'p3',
        providerName: 'Anh Tú Sửa Điện Nước',
        role: 'Thợ kỹ thuật điện lạnh',
        avatar: '', // Dùng Fallback Icon dạng chữ viết tắt
        services: [
            {
                id: 's5',
                title: 'Bảo Dưỡng & Vệ Sinh Máy Lạnh',
                type: 'ĐIỆN LẠNH',
                price: 150000,
                duration: '45 phút',
                desc: 'Kiểm tra tình trạng máy, vệ sinh lưới lọc, dàn nóng và dàn lạnh.',
                image: 'https://images.unsplash.com/photo-1621905251189-08b45d6a269e?w=300&h=200&fit=crop'
            }
        ]
    },
    {
        providerId: 'p4',
        providerName: 'Green Space Sân Vườn',
        role: 'Chăm sóc & Thiết kế cây cảnh',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=faces',
        services: [
            {
                id: 's6',
                title: 'Cắt Tỉa Cây Cảnh & Tạo Dáng Bonsai',
                type: 'SÂN VƯỜN',
                price: 500000,
                duration: '2 giờ',
                desc: 'Cắt tỉa gọn gàng, tạo dáng nghệ thuật phong thủy cho các loại cây cảnh.',
                image: 'https://images.unsplash.com/photo-1585320806297-9794b3e4eeae?w=300&h=200&fit=crop'
            },
            {
                id: 's7',
                title: 'Xử Lý Cỏ Dại & Bón Phân Định Kỳ',
                type: 'SÂN VƯỜN',
                price: 300000,
                duration: '60 phút',
                desc: 'Làm sạch cỏ dại tận gốc, bón phân hữu cơ vi sinh giúp thảm cỏ xanh mướt.',
                image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=300&h=200&fit=crop'
            }
        ]
    },
    {
        providerId: 'p5',
        providerName: 'Thầy Đức Gia Sư',
        role: 'Gia sư luyện thi ngôn ngữ',
        avatar: '',
        services: [
            {
                id: 's8',
                title: 'Gia Sư Tiếng Anh Giao Tiếp Cấp Tốc',
                type: 'GIÁO DỤC',
                price: 200000,
                duration: '90 phút',
                desc: 'Học 1 kèm 1 trực tiếp tại nhà, sửa phát âm và tăng phản xạ nghe nói.',
                image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=300&h=200&fit=crop'
            }
        ]
    },
    {
        providerId: 'p6',
        providerName: 'Pet Care House',
        role: 'Chăm sóc thú cưng lưu động',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&h=100&fit=crop&crop=faces',
        services: [
            {
                id: 's9',
                title: 'Combo Tắm Rửa & Cắt Tỉa Lông Thú Cưng',
                type: 'THÚ CƯNG',
                price: 320000,
                duration: '75 phút',
                desc: 'Tắm thơm, sấy đánh bông lông, vệ sinh tai móng chuyên nghiệp tận nhà.',
                image: 'https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?w=300&h=200&fit=crop'
            }
        ]
    }
];

export default function App() {
    const [favorites, setFavorites] = useState(initialFavorites);
    const [selectedProviderId, setSelectedProviderId] = useState('all');

    // State quản lý việc đặt lịch (Booking Modal)
    const [bookingService, setBookingService] = useState(null);
    const [bookingDate, setBookingDate] = useState('');
    const [bookingTime, setBookingTime] = useState('');
    const [bookingAddress, setBookingAddress] = useState('');
    const [bookingNote, setBookingNote] = useState('');

    // State quản lý thông báo thành công (Toast notification)
    const [toastMessage, setToastMessage] = useState(null);

    // Tính tổng số dịch vụ hiện có trên toàn bộ danh sách yêu thích
    const totalAllServicesCount = favorites.reduce((sum, p) => sum + p.services.length, 0);

    // Lấy danh sách dịch vụ hiển thị ở cột bên phải dựa trên bộ lọc nhà cung cấp
    const displayedServices = favorites.flatMap(provider => {
        if (selectedProviderId !== 'all' && provider.providerId !== selectedProviderId) {
            return [];
        }
        return provider.services.map(service => ({
            ...service,
            providerId: provider.providerId,
            providerName: provider.providerName,
            providerAvatar: provider.avatar,
            providerRole: provider.role
        }));
    });

    // Thao tác xóa dịch vụ
    const handleRemoveService = (providerId, serviceId) => {
        const updated = favorites.map(p => {
            if (p.providerId === providerId) {
                return { ...p, services: p.services.filter(s => s.id !== serviceId) };
            }
            return p;
        });
        setFavorites(updated);
        showToast("Đã xóa dịch vụ khỏi danh mục yêu thích.");
    };

    // Thao tác xóa nhà cung cấp trống
    const handleRemoveProvider = (e, providerId) => {
        e.stopPropagation();
        const updated = favorites.filter(p => p.providerId !== providerId);
        setFavorites(updated);

        if (selectedProviderId === providerId) {
            setSelectedProviderId('all');
        }
        showToast("Đã xóa đối tác khỏi danh sách yêu thích.");
    };

    // Thao tác hiển thị Toast thông báo
    const showToast = (message) => {
        setToastMessage(message);
        setTimeout(() => {
            setToastMessage(null);
        }, 4000);
    };

    // Xử lý đặt lịch
    const handleOpenBooking = (service) => {
        setBookingService(service);
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        setBookingDate(tomorrow.toISOString().split('T')[0]);
        setBookingTime('09:00');
        setBookingAddress('');
        setBookingNote('');
    };

    const handleConfirmBooking = (e) => {
        e.preventDefault();
        if (!bookingDate || !bookingTime || !bookingAddress.trim()) {
            showToast("Vui lòng điền đầy đủ thông tin ngày, giờ và địa chỉ!");
            return;
        }

        setBookingService(null);
        showToast(`🎉 Đặt lịch thành công gói "${bookingService.title}" vào lúc ${bookingTime} ngày ${bookingDate}!`);
    };

    const getInitials = (name) => {
        return name ? name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() : '??';
    };

    return (
        <div className="bg-[#F5EFEB] h-[600px] overflow-hidden text-[#2F416D] pt-3 pb-5 antialiased font-sans flex flex-col justify-between">

            {/* THANH TOAST THÔNG BÁO CAO CẤP */}
            {toastMessage && (
                <div className="fixed top-4 right-4 z-50 bg-[#2F416D] text-[#F5EFEB] px-4 py-3 rounded-2xl shadow-lg border border-[#587C8D]/20 max-w-sm animate-bounce flex items-center gap-2.5">
                    <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                    <span className="text-xs font-semibold">{toastMessage}</span>
                    <button onClick={() => setToastMessage(null)} className="text-[#CBD9E6] hover:text-white ml-auto">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* BỐ CỤC CHÍNH (Tỷ lệ 1:3) */}
            <div className="max-w-7xl w-full mx-auto flex-1">
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-start">

                    {/* CỘT TRÁI (25%): BỘ LỌC DANH SÁCH ĐỐI TÁC (CÓ THANH CUỘN) */}
                    <div className="lg:col-span-1">
                        <div className="bg-white p-3 rounded-2xl border border-[#CBD9E6]/40 shadow-xs">
                            <div className="flex justify-between items-center px-1 mb-2.5">
                                <h2 className="text-[10px] font-black text-[#587C8D] uppercase">
                                    Danh sách nhà cung cấp dịch vụ ({favorites.length})
                                </h2>
                            </div>

                            {/* Thiết lập chiều cao và cuộn dọc độc lập cho danh sách đối tác */}
                            <div className="space-y-1 max-h-[500px] overflow-y-auto pr-1 scrollbar-thin">
                                {/* Lựa chọn hiển thị toàn bộ dịch vụ */}
                                <button
                                    onClick={() => setSelectedProviderId('all')}
                                    className={`w-full text-left px-3 py-2 rounded-xl transition-all flex items-center justify-between text-xs ${selectedProviderId === 'all'
                                        ? 'bg-[#2F416D] text-white font-bold shadow-xs'
                                        : 'text-[#2F416D] hover:bg-[#F5EFEB]/50 border border-transparent'
                                        }`}
                                    Dangerous>
                                    <span className="flex items-center gap-2">
                                        <Store className="w-4 h-4" />
                                        <span>Tất cả nhà cung cấp dịch vụ</span>
                                    </span>

                                </button>

                                {/* Vòng lặp danh sách các nhà cung cấp */}
                                {favorites.map((provider) => {
                                    const isSelected = selectedProviderId === provider.providerId;
                                    const serviceCount = provider.services.length;

                                    return (
                                        <div
                                            key={provider.providerId}
                                            onClick={() => setSelectedProviderId(provider.providerId)}
                                            className={`group w-full text-left px-2.5 py-2 rounded-xl transition-all flex items-center justify-between cursor-pointer border ${isSelected
                                                ? 'bg-white border-[#2F416D] ring-2 ring-[#CBD9E6]/40 shadow-xs font-bold'
                                                : 'bg-transparent border-transparent hover:bg-[#F5EFEB]/30'
                                                }`}
                                        >
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <div className="relative w-8.5 h-8.5 rounded-full overflow-hidden bg-[#F5EFEB] flex items-center justify-center border border-[#CBD9E6]/40 flex-shrink-0 shadow-xs">
                                                    {provider.avatar ? (
                                                        <img src={provider.avatar} alt={provider.providerName} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <span className="text-[11px] font-bold text-[#587C8D]">{getInitials(provider.providerName)}</span>
                                                    )}
                                                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white rounded-full"></span>
                                                </div>

                                                <div className="min-w-0">
                                                    <p className={`text-xs truncate leading-tight ${isSelected ? 'text-[#2F416D]' : 'text-[#2F416D]/90 font-semibold'}`}>
                                                        {provider.providerName}
                                                    </p>
                                                    <p className="text-[10px] text-[#587C8D] truncate mt-0.5 font-normal">{provider.role}</p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 flex-shrink-0 pl-1">
                                                {serviceCount > 0 ? (
                                                    <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${isSelected ? 'bg-[#CBD9E6]/40 text-[#2F416D]' : 'bg-[#F5EFEB] text-[#587C8D]'}`}>
                                                        {serviceCount}
                                                    </span>
                                                ) : (
                                                    <button
                                                        onClick={(e) => handleRemoveProvider(e, provider.providerId)}
                                                        className="p-1 text-[#587C8D] hover:text-rose-500 rounded-md hover:bg-rose-50 transition-colors"
                                                        title="Xóa đối tác không có dịch vụ"
                                                    >
                                                        <Trash2 className="w-3 h-3" />
                                                    </button>
                                                )}
                                                <ChevronRight className={`w-3 h-3 text-[#CBD9E6] group-hover:text-[#587C8D] transition-colors ${isSelected ? 'text-[#2F416D]' : ''}`} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* CỘT PHẢI (75%): DANH SÁCH CÁC GÓI DỊCH VỤ CHI TIẾT (BỔ SUNG KHUNG VIỀN BAO QUANH) */}
                    <div className="lg:col-span-3">
                        <div className="bg-white p-3 rounded-2xl border border-[#CBD9E6]/40 shadow-xs">

                            {/* Thanh thông tin bộ lọc phía trong khung viền */}
                            <div className="flex justify-between items-center bg-[#CBD9E6]/30 px-4 py-2 rounded-xl text-[10px] font-bold text-[#587C8D] uppercase mb-3">
                                <span>Danh mục dịch vụ yêu thích</span>
                            </div>

                            {/* Cân chỉnh chiều cao cuộn max-h-[490px] để cân xứng hoàn hảo với khung viền mới */}
                            <div className="max-h-[500px] overflow-y-auto pr-1 space-y-2 scrollbar-thin">
                                {displayedServices.length > 0 ? (
                                    <div className="grid grid-cols-1 gap-2">
                                        {displayedServices.map((service) => (
                                            <div
                                                key={service.id}
                                                className="bg-[#F5EFEB]/30 rounded-2xl p-3 sm:p-4 border border-[#CBD9E6]/20 shadow-xs hover:bg-[#F5EFEB]/50 transition-all duration-300 flex flex-col sm:flex-row justify-between gap-4 items-start sm:items-center"
                                            >
                                                <div className="flex items-start gap-4 flex-1 min-w-0">
                                                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-white border border-[#CBD9E6]/30 flex-shrink-0">
                                                        {service.image ? (
                                                            <img src={service.image} alt={service.title} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center text-[#587C8D]/40">
                                                                <Tag className="w-6 h-6" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-1 flex-1 min-w-0">
                                                        <div className="flex flex-wrap items-center gap-1.5">
                                                            <span className="text-[9px] font-bold bg-tealtext-white py-0.2 rounded uppercase">
                                                                {service.type}
                                                            </span>
                                                            {selectedProviderId === 'all' && (
                                                                <span className="text-[10px] text-[#587C8D] font-bold flex items-center gap-1">
                                                                    • {service.providerName}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <h3 className="font-extrabold text-sm sm:text-base text-[#2F416D] leading-snug tracking-tight">
                                                            {service.title}
                                                        </h3>

                                                        <p className="text-xs text-[#587C8D] line-clamp-2 leading-relaxed font-normal">
                                                            {service.desc}
                                                        </p>

                                                        <div className="flex items-center gap-4 pt-0.5 text-[11px] text-[#587C8D] font-semibold">
                                                            <span className="flex items-center gap-1 text-[#587C8D]/80">
                                                                <Clock className="w-3.5 h-3.5 text-[#587C8D]" /> {service.duration}
                                                            </span>
                                                            <span className="text-sm font-black text-red-500">
                                                                {service.price.toLocaleString('vi-VN')}đ
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="flex sm:flex-col items-center sm:items-end justify-between sm:justify-center w-full sm:w-auto gap-2 pt-2.5 sm:pt-0 border-t sm:border-t-0 border-[#CBD9E6]/20 flex-shrink-0">
                                                    <button
                                                        onClick={() => handleRemoveService(service.providerId, service.id)}
                                                        className="p-2 text-[#587C8D] hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all order-2 sm:order-1 cursor-pointer"
                                                        title="Xóa dịch vụ này khỏi danh sách yêu thích"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>

                                                    <button
                                                        onClick={() => handleOpenBooking(service)}
                                                        className="flex items-center gap-1.5 bg-[#2F416D] hover:bg-[#2F416D]/90 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl shadow-xs active:scale-95 transition-all order-1 sm:order-2 cursor-pointer w-auto justify-center"
                                                    >
                                                        <CalendarCheck className="w-3.5 h-3.5" /> Đặt dịch vụ ngay
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-16 bg-[#F5EFEB]/20 rounded-3xl border border-[#CBD9E6]/30 shadow-xs space-y-3">
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center mx-auto text-[#587C8D]/40">
                                            <ShoppingBag className="w-6 h-6" />
                                        </div>
                                        <div className="space-y-0.5">
                                            <p className="text-[#2F416D] font-bold text-sm">Không tìm thấy gói dịch vụ</p>
                                            <p className="text-xs text-[#587C8D] max-w-xs mx-auto px-4">
                                                Nhà cung cấp này hiện tại chưa bổ sung hoặc đã xóa hết các gói dịch vụ yêu thích.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                </div>
            </div>

            {/* MODAL ĐẶT LỊCH DỊCH VỤ CAO CẤP */}
            {bookingService && (
                <div className="fixed inset-0 bg-[#2F416D]/55 backdrop-blur-xs flex items-center justify-center p-3 z-50">
                    <div className="bg-white rounded-2xl max-w-md w-full overflow-hidden shadow-xl border border-[#CBD9E6]/30 animate-in fade-in zoom-in duration-150">
                        <div className="bg-[#2F416D] text-[#F5EFEB] p-4.5 relative">
                            <button
                                onClick={() => setBookingService(null)}
                                className="absolute top-3.5 right-3.5 text-[#CBD9E6] hover:text-white p-1 rounded-lg hover:bg-[#587C8D]/30 transition-colors"
                            >
                                <X className="w-4.5 h-4.5" />
                            </button>
                            <span className="text-[8px] font-extrabold bg-[#587C8D] text-white px-2 py-0.5 rounded tracking-wider uppercase mb-1 inline-block">
                                Lập lịch hẹn
                            </span>
                            <h3 className="text-base font-extrabold tracking-tight">{bookingService.title}</h3>
                            <p className="text-[11px] text-[#CBD9E6] mt-0.5">Gói phục vụ bởi: <span className="text-white font-bold">{bookingService.providerName}</span></p>
                        </div>

                        <form onSubmit={handleConfirmBooking} className="p-4.5 space-y-4">
                            <div className="grid grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-[#587C8D] uppercase flex items-center gap-1">
                                        <Calendar className="w-3 h-3" /> Ngày hẹn
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={bookingDate}
                                        onChange={(e) => setBookingDate(e.target.value)}
                                        className="w-full bg-[#F5EFEB]/40 border border-[#CBD9E6]/50 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#2F416D] transition-all font-medium"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-[10px] font-black text-[#587C8D] uppercase flex items-center gap-1">
                                        <Clock className="w-3 h-3" /> Giờ hẹn
                                    </label>
                                    <input
                                        type="time"
                                        required
                                        value={bookingTime}
                                        onChange={(e) => setBookingTime(e.target.value)}
                                        className="w-full bg-[#F5EFEB]/40 border border-[#CBD9E6]/50 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#2F416D] transition-all font-medium"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-[#587C8D] uppercase flex items-center gap-1">
                                    <MapPin className="w-3 h-3" /> Địa chỉ thực hiện dịch vụ
                                </label>
                                <input
                                    type="text"
                                    required
                                    placeholder="Số nhà, tên đường, phường/xã..."
                                    value={bookingAddress}
                                    onChange={(e) => setBookingAddress(e.target.value)}
                                    className="w-full bg-[#F5EFEB]/40 border border-[#CBD9E6]/50 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#2F416D] transition-all font-medium"
                                />
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] font-black text-[#587C8D] uppercase flex items-center gap-1">
                                    <MessageSquare className="w-3 h-3" /> Ghi chú đặc biệt cho thợ
                                </label>
                                <textarea
                                    rows="2"
                                    placeholder="Yêu cầu về kiểu mẫu, chỉ dẫn đường đi..."
                                    value={bookingNote}
                                    onChange={(e) => setBookingNote(e.target.value)}
                                    className="w-full bg-[#F5EFEB]/40 border border-[#CBD9E6]/50 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-[#2F416D] transition-all font-medium resize-none"
                                />
                            </div>

                            <div className="bg-[#F5EFEB]/50 p-3 rounded-xl border border-[#CBD9E6]/30 flex justify-between items-center">
                                <div>
                                    <span className="text-[9px] text-[#587C8D] block font-bold uppercase">Tổng thanh toán sau dịch vụ</span>
                                    <span className="text-base font-black text-[#2F416D]">{bookingService.price.toLocaleString('vi-VN')}đ</span>
                                </div>
                                <span className="text-[10px] bg-[#CBD9E6] text-[#2F416D] px-2.5 py-0.5 rounded-full font-bold">
                                    Tại nhà
                                </span>
                            </div>

                            <div className="flex gap-2.5 pt-1">
                                <button
                                    type="button"
                                    onClick={() => setBookingService(null)}
                                    className="w-1/3 border border-[#CBD9E6] hover:bg-[#F5EFEB] text-[#587C8D] font-bold py-2 px-3 rounded-xl text-xs transition-colors cursor-pointer"
                                >
                                    Hủy bỏ
                                </button>
                                <button
                                    type="submit"
                                    className="w-2/3 bg-[#2F416D] hover:bg-[#2F416D]/90 text-white font-bold py-2 px-3 rounded-xl text-xs shadow-xs active:scale-[0.98] transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                                >
                                    <CheckCircle className="w-4 h-4" /> Xác nhận đặt hẹn
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

        </div>
    );
}