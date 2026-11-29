import React, { useEffect, useState } from "react";

import {
  getPlatformFee,
  updatePlatformFee,
} from "../../api/PlatformFeeApi";

const PlatformFeeManagement = () => {
  const [currentPercent, setCurrentPercent] = useState(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { type, text }

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getPlatformFee();
        setCurrentPercent(Number(data.percent));
        setInput(String(data.percent));
      } catch (error) {
        setMessage({
          type: "error",
          text:
            error.response?.data?.message ||
            "Không tải được mức phí sàn hiện tại.",
        });
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const handleSave = async () => {
    setMessage(null);

    const value = Number(input);

    if (input.trim() === "" || Number.isNaN(value)) {
      setMessage({ type: "error", text: "Vui lòng nhập một con số." });
      return;
    }

    if (value < 0 || value > 100) {
      setMessage({
        type: "error",
        text: "Phí sàn phải nằm trong khoảng từ 0% đến 100%.",
      });
      return;
    }

    try {
      setSaving(true);
      const data = await updatePlatformFee(value);
      setCurrentPercent(Number(data.percent));
      setInput(String(data.percent));
      setMessage({
        type: "success",
        text: `Đã cập nhật phí sàn thành ${data.percent}%.`,
      });
    } catch (error) {
      setMessage({
        type: "error",
        text:
          error.response?.data?.message ||
          "Cập nhật thất bại, vui lòng thử lại.",
      });
    } finally {
      setSaving(false);
    }
  };

  // Ví dụ minh họa trên đơn 500.000đ.
  const previewPercent = Number(input);
  const previewValid =
    input.trim() !== "" &&
    !Number.isNaN(previewPercent) &&
    previewPercent >= 0 &&
    previewPercent <= 100;
  const previewFee = previewValid
    ? Math.round((500000 * previewPercent) / 100)
    : null;

  const money = (n) => `${Number(n).toLocaleString("vi-VN")}đ`;

  return (
    <div className="w-full bg-white text-navy antialiased font-sans p-4">
      <div className="border-b border-sky/30 pb-3 mb-4">
        <h1 className="text-sm font-bold text-navy tracking-tight">
          Cấu hình phí sàn
        </h1>
        <p className="text-[10px] text-teal/80 mt-0.5">
          Phí nền tảng thu trên mỗi đơn hoàn thành, áp dụng cho cả đơn thanh
          toán online và đơn tiền mặt.
        </p>
      </div>

      {loading ? (
        <p className="text-xs text-teal/80">Đang tải...</p>
      ) : (
        <div className="max-w-md space-y-4">
          <div className="bg-beige/20 border border-sky/30 rounded-xl p-4">
            <p className="text-[11px] text-teal/80">Mức phí đang áp dụng</p>
            <p className="text-2xl font-bold text-navy mt-1">
              {currentPercent === null ? "—" : `${currentPercent}%`}
            </p>
          </div>

          <div className="border border-sky/30 rounded-xl p-4 space-y-3">
            <label className="block text-xs font-semibold text-navy">
              Mức phí mới (%)
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="w-32 border border-sky/40 rounded-lg px-3 py-2 text-sm outline-none focus:border-teal"
              />
              <span className="text-sm text-navy">%</span>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="ml-auto px-4 py-2 rounded-lg bg-navy text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {saving ? "Đang lưu..." : "Lưu thay đổi"}
              </button>
            </div>

            {previewFee !== null && (
              <p className="text-[11px] text-teal/80">
                Ví dụ đơn {money(500000)}: phí sàn {money(previewFee)}, thợ
                thực nhận {money(500000 - previewFee)}.
              </p>
            )}

            {message && (
              <p
                className={`text-xs ${
                  message.type === "success"
                    ? "text-emerald-600"
                    : "text-red-600"
                }`}
              >
                {message.text}
              </p>
            )}
          </div>

          <p className="text-[10px] text-teal/80">
            Mức mới chỉ áp dụng cho các đơn hoàn thành sau khi lưu. Các khoản
            đã quyết toán trước đó giữ nguyên mức phí lúc đó.
          </p>
        </div>
      )}
    </div>
  );
};

export default PlatformFeeManagement;