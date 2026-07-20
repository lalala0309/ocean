export default function BookingStepCard({ currentStep }) {
  const steps = [
    { key: "SELECT_PROVIDER", label: "Chọn cửa hàng" },
    { key: "SELECT_PACKAGE", label: "Chọn gói dịch vụ" },
    { key: "SEND_LOCATION", label: "Gửi vị trí" },
    { key: "SELECT_PAYMENT", label: "Chọn thanh toán" },
    { key: "CONFIRM_BOOKING", label: "Xác nhận đặt" },
  ];

  const currentIndex = steps.findIndex((s) => s.key === currentStep);

  return (
    <div className="rounded-xl border bg-white p-3 shadow-sm">
      <div className="mb-2 font-semibold text-slate-800">Đặt dịch vụ</div>

      <div className="space-y-2">
        {steps.map((step, index) => {
          const done = index < currentIndex;
          const active = index === currentIndex;

          return (
            <div
              key={step.key}
              className={`flex items-center gap-2 text-sm ${
                active ? "font-semibold text-blue-600" : "text-slate-600"
              }`}
            >
              <span>
                {done ? "✅" : active ? "⏳" : "○"}
              </span>
              <span>{index + 1}. {step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}