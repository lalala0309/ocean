export default function PaymentMethodCard({ onSelect }) {
  return (
    <div className="rounded-xl border bg-white p-3 shadow-sm">
      <div className="font-semibold text-slate-800">
        Chọn phương thức thanh toán
      </div>

      <button
        onClick={() => onSelect("PAY_AFTER_DONE")}
        className="mt-3 w-full rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-slate-50"
      >
        Thanh toán khi làm xong
      </button>
    </div>
  );
}