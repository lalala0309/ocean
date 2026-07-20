export default function BookingConfirmCard({ data, onConfirm, onCancel }) {
  const price = data?.package?.price || data?.package?.basePrice || 0;

  return (
    <div className="rounded-xl border bg-white p-3 shadow-sm">
      <div className="font-semibold text-slate-800">
        Xác nhận đặt dịch vụ
      </div>

      <div className="mt-3 space-y-1 text-sm text-slate-700">
        <div>
          <b>Cửa hàng:</b> {data?.provider?.shopName}
        </div>

        <div>
          <b>Gói dịch vụ:</b> {data?.package?.packageName || data?.package?.name}
        </div>

        <div>
          <b>Giá:</b> {price.toLocaleString("vi-VN")}đ
        </div>

        <div>
          <b>Thời lượng:</b> {data?.package?.durationMinutes || 0} phút
        </div>

        <div>
          <b>Vị trí:</b> Vị trí hiện tại của bạn
        </div>

        <div>
          <b>Thanh toán:</b> Thanh toán khi làm xong
        </div>
      </div>

      <div className="mt-3 flex gap-2">
        <button
          onClick={onCancel}
          className="flex-1 rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-slate-50"
        >
          Chọn lại
        </button>

        <button
          onClick={onConfirm}
          className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Xác nhận đặt
        </button>
      </div>
    </div>
  );
}