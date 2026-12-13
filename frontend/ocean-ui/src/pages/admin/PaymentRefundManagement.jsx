import { formatPaymentDateTime } from "../../utils/paymentTime";

import {
    useEffect,
    useRef,
    useState,
} from 'react';

import {
    getRefundById,
    getRefundsPage,
} from '../../api/PaymentRefundApi';

const PAGE_SIZE = 10;

// Trạng thái đã kết thúc thì không cần hỏi lại liên tục
const FINAL_STATUSES = ['COMPLETED', 'FAILED', 'CANCELLED'];

const PaymentRefundManagement = () => {
    // State quản lý Tab đang chọn và Item đang mở Modal
    const [activeTab, setActiveTab] = useState('ALL');
    const [selectedRefund, setSelectedRefund] = useState(null);
    const [refunds, setRefunds] = useState([]);

    const [page, setPage] = useState(0);
    const [totalElements, setTotalElements] = useState(0);
    const [counts, setCounts] = useState([]);
    const requestSeq = useRef(0);

    const totalPages = Math.max(1, Math.ceil(totalElements / PAGE_SIZE));

    // Phân trang ở server: chỉ tải trang đang xem
    const loadRefunds = async () => {
        const seq = ++requestSeq.current;

        try {
            const data = await getRefundsPage({
                status: activeTab === 'ALL' ? undefined : activeTab,
                page,
                size: PAGE_SIZE,
            });

            if (seq !== requestSeq.current) {
                return;
            }

            const content = data?.content ?? [];

            setRefunds(content);
            setTotalElements(data?.totalElements ?? 0);
            setCounts(data?.counts ?? []);

            // Trang hiện tại bị trống thì lùi 1 trang
            if (content.length === 0 && page > 0) {
                setPage(page - 1);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const isRefundModalOpen = selectedRefund !== null;

    // Tải khi đổi trang / đổi tab, sau đó 20 giây một lần.
    // Popup đang mở hoặc tab trình duyệt bị ẩn thì không tải danh sách.
    useEffect(() => {
        if (isRefundModalOpen) {
            return undefined;
        }

        loadRefunds();

        const intervalId = setInterval(() => {
            if (!document.hidden) {
                loadRefunds();
            }
        }, 20000);

        return () => {
            clearInterval(intervalId);
        };
    }, [isRefundModalOpen, activeTab, page]);

    const openRefundId = selectedRefund?.refundId;
    const openRefundFinished = FINAL_STATUSES.includes(selectedRefund?.status);

    // Popup đang mở: chỉ hỏi đúng yêu cầu đó mỗi 3 giây để tự đóng khi webhook xác nhận.
    useEffect(() => {
        if (!openRefundId || openRefundFinished) {
            return undefined;
        }

        let ignore = false;

        const intervalId = setInterval(async () => {
            if (document.hidden) {
                return;
            }

            try {
                const latest = await getRefundById(openRefundId);

                if (!ignore) {
                    setRefunds((list) =>
                        list.map((refund) =>
                            refund.refundId === latest.refundId ? latest : refund,
                        ),
                    );
                }
            } catch (error) {
                console.error(error);
            }
        }, 3000);

        return () => {
            ignore = true;
            clearInterval(intervalId);
        };
    }, [openRefundId, openRefundFinished]);

    useEffect(() => {
        if (!selectedRefund) {
            return;
        }

        const latestRefund = refunds.find(
            (refund) =>
                refund.refundId === selectedRefund.refundId,
        );

        if (!latestRefund) {
            return;
        }

        // Cập nhật dữ liệu mới nhất vào popup.
        setSelectedRefund((currentRefund) => ({
            ...currentRefund,

            id: latestRefund.refundCode,
            status: latestRefund.status,

            bankName:
                latestRefund.customerBankCode || '-',

            accountNumber:
                latestRefund.customerAccountNumber || '-',

            accountName:
                latestRefund.customerAccountName || '-',

            processedAt: latestRefund.processedAt,
            completedAt: latestRefund.completedAt,

            bankTransactionId:
                latestRefund.bankTransactionId,

            bankReferenceCode:
                latestRefund.bankReferenceCode,
        }));
    }, [refunds]);

    // Hiển thị thời điểm hoàn tiền theo giờ Việt Nam.
    const formatDateTime = (dateTime) => {
        const formatted = formatPaymentDateTime(dateTime);
        return formatted === "—" ? "-" : formatted;
    };

    const refundList = refunds.map((refund) => ({
        id: refund.refundCode,
        refundId: refund.refundId,

        bookingCode: `BK-${refund.bookingId}`,
        bookingId: refund.bookingId,

        customerName:
            refund.customerAccountName ||
            `Khách hàng #${refund.customerId}`,

        phone: `ID khách hàng: ${refund.customerId}`,

        bankName: refund.customerBankCode || '-',

        accountNumber:
            refund.customerAccountNumber || '-',

        accountName:
            refund.customerAccountName || '-',

        amount: Number(refund.amount || 0),

        reason:
            refund.failureReason ||
            'Yêu cầu hoàn tiền cho đơn hàng',

        status: refund.status,

        createdAt: formatDateTime(refund.createdAt),

        processedAt: refund.processedAt,
        completedAt: refund.completedAt,
        bankTransactionId: refund.bankTransactionId,
        bankReferenceCode: refund.bankReferenceCode,
    }));

    // Số đếm tính trên toàn bộ yêu cầu hoàn tiền (server trả về)
    const getStatusCount = (status) =>
        counts
            .filter((item) => status === 'ALL' || item.status === status)
            .reduce((sum, item) => sum + Number(item.total), 0);

    const tabs = [
        {
            id: 'ALL',
            label: 'Tất cả',
            count: getStatusCount('ALL'),
        },
        {
            id: 'PENDING',
            label: 'Chờ hoàn',
            count: getStatusCount('PENDING'),
        },
        {
            id: 'PROCESSING',
            label: 'Đang xử lý',
            count: getStatusCount('PROCESSING'),
        },
        {
            id: 'COMPLETED',
            label: 'Hoàn tất',
            count: getStatusCount('COMPLETED'),
        },
        {
            id: 'FAILED',
            label: 'Thất bại',
            count: getStatusCount('FAILED'),
        },
        {
            id: 'REVIEW_REQUIRED',
            label: 'Tạm giữ',
            count: getStatusCount('REVIEW_REQUIRED'),
        },
    ];

    // Server đã lọc theo tab
    const filteredRefunds = refundList;

    const handleTabChange = (tabId) => {
        if (tabId === activeTab) {
            return;
        }

        setRefunds([]);
        setTotalElements(0);
        setActiveTab(tabId);
        setPage(0);
    };

    // Helper render Badge trạng thái theo chuẩn tone màu
    const renderStatusBadge = (status) => {
        const config = {
            WAITING_BANK_INFO: { text: 'Thiếu tài khoản', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
            PENDING: { text: 'Chờ hoàn', bg: 'bg-sky-50 text-[#4A677A] border-sky/30' },
            PROCESSING: { text: 'Đang xử lý', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
            COMPLETED: { text: 'Thành công', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            FAILED: { text: 'Thất bại', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
            REVIEW_REQUIRED: { text: 'Tạm giữ', bg: 'bg-orange-50 text-orange-700 border-orange-200' },
            CANCELLED: { text: 'Đã hủy', bg: 'bg-gray-50 text-gray-600 border-gray-200' },
        };
        const item = config[status] || { text: status, bg: 'bg-gray-50 text-gray-700 border-gray-200' };
        return (
            <span className={`px-2 py-0.5 text-[10px] font-semibold border rounded-full ${item.bg}`}>
                {item.text}
            </span>
        );
    };

    return (
        <div className="w-full bg-white text-navy antialiased font-sans p-4">
            {/* Header */}
            <div className="border-b border-sky/30 pb-3 mb-4">
                <h1 className="text-sm font-bold text-navy tracking-tight">Quản lý hoàn tiền</h1>
                <p className="text-[10px] text-teal/80 mt-0.5">
                    Theo dõi các yêu cầu hoàn tiền của khách hàng. Hoàn tiền được hệ thống xử lý tự động qua SePay.
                </p>
            </div>

            {/* 1. BỘ TAB CONTAINER THEO STYLE ĐỒNG BỘ */}
            <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center gap-1.5">
                {tabs.map((tab) => {
                    const isSelected = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            onClick={() => handleTabChange(tab.id)}
                            className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${isSelected
                                ? 'bg-[#4A677A] text-white border-[#4A677A] shadow-xs'
                                : 'bg-white text-teal/70 hover:text-navy border-sky/20'
                                }`}
                        >
                            <span>{tab.label}</span>
                            {tab.count !== null && (
                                <span
                                    className={`px-1.5 py-0.2 text-[9px] rounded-full font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-sky/20 text-[#4A677A]'
                                        }`}
                                >
                                    {tab.count}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* 2. BẢNG DỮ LIỆU ĐỒNG BỘ MÀU SẮC */}
            <div className="overflow-x-auto border border-sky/30 rounded-xl shadow-xs">
                <table className="w-full text-left text-xs text-navy/80">
                    <thead className="bg-beige/30 border-b border-sky/30 text-[11px] font-bold text-navy uppercase">
                        <tr>
                            <th className="p-3">Mã GD / Booking</th>
                            <th className="p-3">Khách hàng</th>
                            <th className="p-3">Ngân hàng nhận</th>
                            <th className="p-3">Số tiền</th>
                            <th className="p-3">Trạng thái</th>
                            <th className="p-3">Thời gian</th>
                            <th className="p-3 text-right">Chi tiết</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-sky/10">
                        {filteredRefunds.length > 0 ? (
                            filteredRefunds.map((item) => (
                                <tr key={item.id} className="hover:bg-beige/10 transition-colors">
                                    <td className="p-3">
                                        <p className="font-semibold text-navy">{item.id}</p>
                                        <p className="text-[10px] text-teal/70">{item.bookingCode}</p>
                                    </td>
                                    <td className="p-3">
                                        <p className="font-medium text-navy">{item.customerName}</p>
                                        <p className="text-[10px] text-teal/70">{item.phone}</p>
                                    </td>
                                    <td className="p-3">
                                        {item.bankName !== '-' ? (
                                            <div>
                                                <p className="font-medium text-navy/90">{item.bankName}</p>
                                                <p className="text-[10px] text-teal/70 font-mono">{item.accountNumber}</p>
                                            </div>
                                        ) : (
                                            <span className="text-teal/50 italic">Chưa cung cấp</span>
                                        )}
                                    </td>
                                    <td className="p-3 font-semibold text-navy">
                                        {item.amount.toLocaleString('vi-VN')} đ
                                    </td>
                                    <td className="p-3">{renderStatusBadge(item.status)}</td>
                                    <td className="p-3 text-teal/70 text-[11px]">{item.createdAt}</td>
                                    <td className="p-3 text-right">
                                        <button
                                            onClick={() => setSelectedRefund(item)}
                                            className="px-2.5 py-1 text-[11px] bg-[#4A677A] hover:bg-[#3b5363] text-white font-medium rounded-md transition-colors shadow-xs cursor-pointer"
                                        >
                                            Xem chi tiết
                                        </button>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="7" className="p-6 text-center text-teal/60 italic">
                                    Không có dữ liệu ở mục này.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {totalElements > 0 && (
                <div className="flex items-center justify-between mt-3 text-[11px] text-teal/80">
                    <span>
                        Đang hiển thị {filteredRefunds.length} / {totalElements} yêu cầu
                    </span>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={page <= 0}
                            onClick={() => setPage(page - 1)}
                            className="px-3 py-1 border border-sky/40 rounded-md text-navy font-medium cursor-pointer hover:bg-beige/20 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            ‹ Trước
                        </button>

                        <span className="font-semibold">
                            Trang {page + 1}/{totalPages}
                        </span>

                        <button
                            type="button"
                            disabled={page + 1 >= totalPages}
                            onClick={() => setPage(page + 1)}
                            className="px-3 py-1 border border-sky/40 rounded-md text-navy font-medium cursor-pointer hover:bg-beige/20 disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            Sau ›
                        </button>
                    </div>
                </div>
            )}

            {/* 3. MODAL XỬ LÝ (VIETQR) */}
            {selectedRefund && (
                <div className="fixed inset-0 bg-navy/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-xl overflow-hidden border border-sky/30 animate-in fade-in zoom-in-95 duration-150">

                        {/* Modal Header */}
                        <div className="px-5 py-4 border-b border-sky/30 flex items-center justify-between bg-white">
                            <div>
                                <h3 className="text-base font-bold text-navy">
                                    Chi tiết hoàn tiền #{selectedRefund.id}
                                </h3>

                                <p className="text-[11px] text-teal/70 mt-1">
                                    Mã Booking: {selectedRefund.bookingCode}
                                </p>
                            </div>

                            <div className="flex items-center gap-3">
                                {renderStatusBadge(selectedRefund.status)}

                                <button
                                    type="button"
                                    onClick={() => setSelectedRefund(null)}
                                    className="w-8 h-8 flex items-center justify-center rounded-full text-teal/60 hover:text-navy hover:bg-beige/30 transition-colors cursor-pointer"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto">

                            {/* Lý do hoàn tiền */}
                            <div className="bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-800">
                                <span className="font-semibold">
                                    ◉ Lý do hoàn tiền:
                                </span>

                                <span className="ml-1">
                                    {selectedRefund.reason}
                                </span>
                            </div>

                            {/* Thông tin hoàn tiền (chỉ xem) */}
                            <div className="rounded-xl border border-sky/20 bg-white p-4 space-y-2 text-xs">
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Số tiền hoàn</span>
                                    <strong className="text-navy text-right break-all">
                                        {`${selectedRefund.amount.toLocaleString('vi-VN')} đ`}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Ngân hàng</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.bankName}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Số tài khoản</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.accountNumber}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Chủ tài khoản</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.accountName}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Thời gian tạo</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.createdAt}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Bắt đầu hoàn</span>
                                    <strong className="text-navy text-right break-all">
                                        {formatDateTime(selectedRefund.processedAt)}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Hoàn tất lúc</span>
                                    <strong className="text-navy text-right break-all">
                                        {formatDateTime(selectedRefund.completedAt)}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Mã giao dịch</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.bankTransactionId || '-'}
                                    </strong>
                                </div>
                                <div className="flex items-start justify-between gap-3">
                                    <span className="text-teal/80 shrink-0">Mã tham chiếu</span>
                                    <strong className="text-navy text-right break-all">
                                        {selectedRefund.bankReferenceCode || '-'}
                                    </strong>
                                </div>
                            </div>
                        </div>

                        {/* Modal Footer */}
                        <div className="px-5 py-4 bg-white border-t border-sky/30 flex items-center justify-end text-xs">
                            <button
                                type="button"
                                onClick={() => setSelectedRefund(null)}
                                className="px-4 py-2 border border-sky/40 rounded-lg text-navy hover:bg-beige/20 font-medium cursor-pointer transition-colors"
                            >
                                Đóng
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PaymentRefundManagement;
