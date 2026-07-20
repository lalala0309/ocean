export default function PackageCard({
  item,
  onSelect,
}) {
  if (!item || typeof item !== "object") {
    return null;
  }

  const packageName =
    item.packageName ||
    item.name ||
    "Gói dịch vụ";

  const rawPrice =
    item.price ??
    item.basePrice ??
    item.totalPrice ??
    0;

  const price = Number(rawPrice);

  const displayPrice = Number.isFinite(price)
    ? `${price.toLocaleString("vi-VN")}đ`
    : "Chưa có giá";

  const durationMinutes =
    Number(item.durationMinutes) || 0;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
      <div className="font-semibold text-slate-800">
        {packageName}
      </div>

      {durationMinutes > 0 && (
        <div className="mt-1 text-sm text-slate-600">
          Thời lượng: {durationMinutes} phút
        </div>
      )}

      <div className="mt-1 text-sm font-semibold text-blue-600">
        {displayPrice}
      </div>

      {item.description && (
        <div className="mt-1 text-sm leading-relaxed text-slate-500">
          {item.description}
        </div>
      )}

      <button
        type="button"
        onClick={() => onSelect?.(item)}
        className="mt-3 w-full rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
      >
        Chọn gói này
      </button>
    </div>
  );
}