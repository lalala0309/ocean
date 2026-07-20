export default function LocationRequestCard({ onSendLocation }) {
  const handleClick = () => {
    if (!navigator.geolocation) {
      alert("Trình duyệt không hỗ trợ lấy vị trí.");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        onSendLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      () => {
        alert("Không thể lấy vị trí. Vui lòng cho phép quyền vị trí.");
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  };

  return (
    <div className="rounded-xl border bg-white p-3 shadow-sm">
      <div className="font-semibold text-slate-800">
        Gửi vị trí hiện tại
      </div>

      <div className="mt-1 text-sm text-slate-600">
        Ocean cần vị trí hiện tại của bạn để cửa hàng biết nơi đến thực hiện dịch vụ.
      </div>

      <button
        onClick={handleClick}
        className="mt-3 w-full rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Gửi vị trí hiện tại
      </button>
    </div>
  );
}