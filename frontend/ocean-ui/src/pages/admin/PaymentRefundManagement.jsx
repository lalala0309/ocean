import React, {
  useEffect,
  useState,
} from 'react';

import {
  getAllRefunds,
  markRefundProcessing,
} from '../../api/PaymentRefundApi';

const PaymentRefundManagement = () => {
  // State quản lý Tab đang chọn và Item đang mở Modal
  const [activeTab, setActiveTab] = useState('ALL');
  const [selectedRefund, setSelectedRefund] = useState(null);
  const [refunds, setRefunds] = useState([]);
  const [isStartingProcessing, setIsStartingProcessing] =
    useState(false);

  const loadRefunds = async () => {
    try {
      const data = await getAllRefunds();
      console.log("Refund List:", data);
      setRefunds(data);
    } catch (error) {
      console.error(error);
    }
  };

  useEffect(() => {
    loadRefunds();

    const intervalId = setInterval(() => {
      loadRefunds();
    }, 3000);

    return () => {
      clearInterval(intervalId);
    };
  }, []);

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

    // Webhook đã xác nhận hoàn tiền thành công
    // thì tự đóng popup.
    if (latestRefund.status === 'COMPLETED') {
      setSelectedRefund(null);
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

  const handleStartProcessing = async () => {
    if (
      !selectedRefund ||
      selectedRefund.status !== 'PENDING' ||
      isStartingProcessing
    ) {
      return;
    }

    try {
      setIsStartingProcessing(true);

      const updatedRefund =
        await markRefundProcessing(
          selectedRefund.refundId,
        );

      await loadRefunds();

      setSelectedRefund((currentRefund) => ({
        ...currentRefund,
        ...updatedRefund,
        status: 'PROCESSING',
      }));
    } catch (error) {
      console.error(
        'Không thể bắt đầu xử lý hoàn tiền:',
        error,
      );

      alert(
        error?.response?.data?.message ||
        'Không thể cập nhật trạng thái hoàn tiền.',
      );
    } finally {
      setIsStartingProcessing(false);
    }
  };
 
  const formatDateTime = (dateTime) => {
    if (!dateTime) {
      return '-';
    }

    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateTime));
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

  // Tính số lượng cho Tabs
  const getStatusCount = (status) =>
    refundList.filter((item) => item.status === status).length;

  const tabs = [
    {
      id: 'ALL',
      label: 'Tất cả',
      count: refundList.length,
    },
    {
      id: 'WAITING_BANK_INFO',
      label: 'Chờ cập nhật TK',
      count: getStatusCount('WAITING_BANK_INFO'),
    },
    {
      id: 'PENDING',
      label: 'Chờ xử lý',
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
  ];

  // Lọc danh sách theo Tab
  const filteredRefunds =
    activeTab === 'ALL'
      ? refundList
      : refundList.filter((item) => item.status === activeTab);

  // Helper render Badge trạng thái theo chuẩn tone màu
  const renderStatusBadge = (status) => {
    const config = {
      WAITING_BANK_INFO: { text: 'Chờ khách nhập STK', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
      PENDING: { text: 'Chờ duyệt', bg: 'bg-sky-50 text-[#4A677A] border-sky/30' },
      PROCESSING: { text: 'Đang xử lý', bg: 'bg-purple-50 text-purple-700 border-purple-200' },
      COMPLETED: { text: 'Thành công', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
      FAILED: { text: 'Thất bại', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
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
          Theo dõi và xử lý các yêu cầu hoàn tiền của khách hàng.
        </p>
      </div>

      {/* 1. BỘ TAB CONTAINER THEO STYLE ĐỒNG BỘ */}
      <div className="bg-beige/20 border border-sky/30 p-2 rounded-xl mb-4 flex flex-wrap items-center gap-1.5">
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1 text-[11px] font-bold rounded-md border transition-all duration-200 cursor-pointer flex items-center gap-1.5 ${
                isSelected
                  ? 'bg-[#4A677A] text-white border-[#4A677A] shadow-xs'
                  : 'bg-white text-teal/70 hover:text-navy border-sky/20'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== null && (
                <span
                  className={`px-1.5 py-0.2 text-[9px] rounded-full font-bold ${
                    isSelected ? 'bg-white/20 text-white' : 'bg-sky/20 text-[#4A677A]'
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
              <th className="p-3 text-right">Thao tác</th>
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
                      {item.status === 'PENDING' ? 'Xử lý hoàn tiền' : 'Xem chi tiết'}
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

      {/* 3. MODAL XỬ LÝ (VIETQR) */}
      {selectedRefund && (
        <div className="fixed inset-0 bg-navy/40 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl overflow-hidden border border-sky/30 animate-in fade-in zoom-in-95 duration-150">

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

              {/* Nội dung chính */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* CỘT TRÁI */}
                <div className="rounded-xl border border-sky/20 bg-white p-4">

                  <p className="text-[11px] font-bold text-[#4A677A] uppercase tracking-wide mb-2">
                    Thông tin tài khoản nhận
                  </p>

                  {/* Danh sách thông tin */}
                  <div className="space-y-2 text-xs">

                    <p>
                      <span className="text-teal/80">Ngân hàng:</span>{' '}
                      <strong className="text-navy">
                        {selectedRefund.bankName}
                      </strong>
                    </p>

                    <p>
                      <span className="text-teal/80">Số tài khoản:</span>{' '}
                      <strong className="text-navy font-mono">
                        {selectedRefund.accountNumber}
                      </strong>
                    </p>

                    <p>
                      <span className="text-teal/80">Chủ tài khoản:</span>{' '}
                      <strong className="text-navy uppercase">
                        {selectedRefund.accountName}
                      </strong>
                    </p>

                    <p>
                      <span className="text-teal/80">Số tiền hoàn:</span>{' '}
                      <strong className="text-rose-600">
                        {selectedRefund.amount.toLocaleString('vi-VN')} đ
                      </strong>
                    </p>

                    <p>
                      <span className="text-teal/80">Nội dung:</span>{' '}
                      <strong className="text-navy">
                        SEVQR HOAN TIEN {selectedRefund.id}
                      </strong>
                    </p>

                  </div>

                  {/* Trạng thái xử lý */}
                  <div className="mt-4 rounded-xl border border-sky-300 bg-sky-50/50 p-3">
                    <p className="text-[10px] font-bold text-[#4A677A] uppercase">
                      Trạng thái xử lý
                    </p>

                    {selectedRefund.status === 'WAITING_BANK_INFO' && (
                      <div className="mt-2 flex items-start gap-2">
                        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />

                        <p className="text-[11px] leading-5 text-amber-700">
                          Chờ khách hàng cập nhật thông tin tài khoản nhận hoàn tiền.
                        </p>
                      </div>
                    )}

                    {selectedRefund.status === 'PENDING' && (
                      <div className="mt-2 flex items-start gap-2">
                        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-sky-500 shrink-0" />

                        <p className="text-[11px] leading-5 text-sky-700">
                          Chờ Admin bắt đầu xử lý và thực hiện chuyển khoản.
                        </p>
                      </div>
                    )}

                    {selectedRefund.status === 'PROCESSING' && (
                      <div className="mt-2 flex items-start gap-2">
                        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0 animate-pulse" />

                        <p className="text-[11px] leading-5 text-purple-700">
                          Đang xử lý và chờ SePay xác nhận giao dịch tiền ra.
                        </p>
                      </div>
                    )}

                    {selectedRefund.status === 'COMPLETED' && (
                      <div className="mt-2 flex items-start gap-2">
                        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />

                        <p className="text-[11px] leading-5 text-emerald-700">
                          Giao dịch hoàn tiền đã được xác nhận thành công.
                        </p>
                      </div>
                    )}

                    {selectedRefund.status === 'FAILED' && (
                      <div className="mt-2 flex items-start gap-2">
                        <span className="mt-1 w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />

                        <p className="text-[11px] leading-5 text-rose-700">
                          Giao dịch hoàn tiền không thành công.
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Lưu ý */}
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3">
                    <div className="flex items-start gap-2">
                      <span className="text-amber-600 mt-0.5">
                        ⓘ
                      </span>

                      <p className="text-[11px] leading-5 text-amber-800">
                        Admin kiểm tra đúng số tiền và nội dung chuyển khoản trước khi xác nhận giao dịch trên ứng dụng ngân hàng.
                      </p>
                    </div>
                  </div>
                </div>

                {/* CỘT PHẢI - QR */}
                <div className="rounded-xl border border-sky/20 bg-white p-4 flex flex-col">

                  {selectedRefund.accountNumber !== '-' &&
                  (
                    selectedRefund.status === 'PROCESSING' ||
                    selectedRefund.status === 'COMPLETED'
                  ) ? (
                    <>
                      <div className="text-center">
                        <p className="text-[12px] font-bold text-navy uppercase tracking-wide">
                          QR hoàn tiền
                        </p>

                        <p className="text-[10px] text-teal/70 mt-1">
                          Quét bằng ứng dụng ngân hàng
                        </p>
                      </div>

                      {/* QR lớn hơn */}
                      <div className="mt-4 flex justify-center">
                        <div className="rounded-xl border border-sky/30 bg-white p-3 shadow-sm">
                          <img
                            src={`https://img.vietqr.io/image/${selectedRefund.bankName}-${selectedRefund.accountNumber}-compact2.png?amount=${selectedRefund.amount}&addInfo=SEVQR%20HOAN%20TIEN%20${selectedRefund.id}`}
                            alt={`VietQR hoàn tiền ${selectedRefund.id}`}
                            className="w-64 h-64 object-contain rounded-lg bg-white"
                          />
                        </div>
                      </div>

                      {/* Thông tin dưới QR */}
                      <div className="mt-4 rounded-xl bg-beige/20 border border-sky/20 p-3 space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-[10px] text-teal/70">
                            Số tiền
                          </span>

                          <strong className="text-[12px] text-rose-600">
                            {selectedRefund.amount.toLocaleString('vi-VN')} đ
                          </strong>
                        </div>

                        <div className="flex items-start justify-between gap-3">
                          <span className="text-[10px] text-teal/70 shrink-0">
                            Nội dung
                          </span>

                          <strong className="text-[11px] text-navy text-right break-all">
                            SEVQR HOAN TIEN {selectedRefund.id}
                          </strong>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 min-h-80 flex flex-col items-center justify-center text-center">
                      <div className="w-14 h-14 rounded-full bg-amber-50 flex items-center justify-center text-2xl">
                        🏦
                      </div>

                      {selectedRefund.status === 'PENDING' ? (
                        <>
                          <p className="mt-3 text-[12px] font-semibold text-navy">
                            Chờ Admin bắt đầu xử lý
                          </p>

                          <p className="mt-1 text-[10px] leading-4 text-teal/60 max-w-xs text-center">
                            QR sẽ được tạo sau khi Admin bấm
                            <strong> "Bắt đầu xử lý"</strong>.
                          </p>
                        </>
                      ) : (
                        <>
                          <p className="mt-3 text-[12px] font-semibold text-navy">
                            Chưa có thông tin tài khoản
                          </p>

                          <p className="mt-1 text-[10px] leading-4 text-teal/60 max-w-xs">
                            QR sẽ được hiển thị sau khi khách hàng cập nhật tài khoản nhận hoàn tiền.
                          </p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-4 bg-white border-t border-sky/30 flex items-center justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setSelectedRefund(null)}
                className="px-4 py-2 border border-sky/40 rounded-lg text-navy hover:bg-beige/20 font-medium cursor-pointer transition-colors"
              >
                Đóng
              </button>

              {selectedRefund.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={handleStartProcessing}
                  disabled={isStartingProcessing}
                  className="px-4 py-2 bg-[#4A677A] hover:bg-[#3b5363] text-white rounded-lg font-medium shadow-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isStartingProcessing
                    ? 'Đang cập nhật...'
                    : 'Bắt đầu xử lý'}
                </button>
              )}

              {selectedRefund.status === 'PROCESSING' && (
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-purple-200 bg-purple-50">
                  <div className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></div>

                  <span className="text-purple-700 font-medium">
                    Đang chờ SePay xác nhận giao dịch...
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentRefundManagement;