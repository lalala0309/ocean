import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  ShieldCheck,
} from "lucide-react";
import { changeMyPassword } from "../../api/UserApi";

const getToken = () => localStorage.getItem("token");

const EMPTY_FORM = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const HIDDEN_FIELDS = {
  currentPassword: false,
  newPassword: false,
  confirmPassword: false,
};

const FIELDS = [
  {
    key: "currentPassword",
    label: "Mật khẩu hiện tại",
    placeholder: "Nhập mật khẩu hiện tại",
  },
  {
    key: "newPassword",
    label: "Mật khẩu mới",
    placeholder: "Nhập mật khẩu mới",
  },
  {
    key: "confirmPassword",
    label: "Xác nhận mật khẩu mới",
    placeholder: "Nhập lại mật khẩu mới",
  },
];

const inputClass =
  "w-full rounded-lg border border-[#CBD9E6] bg-white " +
  "px-3 py-2 text-[12px] leading-5 text-[#2F416D] outline-none " +
  "transition-colors duration-200 " +
  "focus:border-[#587C8D] focus:ring-2 focus:ring-[#587C8D]/15";

export default function ChangePasswordSection() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [visible, setVisible] = useState({ ...HIDDEN_FIELDS });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleFieldChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    setError("");
    setSuccess("");

    const token = getToken();
    if (!token) {
      navigate("/login");
      return;
    }

    const { currentPassword, newPassword, confirmPassword } = form;

    if (
      !currentPassword.trim() ||
      !newPassword.trim() ||
      !confirmPassword.trim()
    ) {
      setError("Vui lòng nhập đầy đủ thông tin mật khẩu.");
      return;
    }

    if (newPassword.length < 8) {
      setError("Mật khẩu mới phải có ít nhất 8 ký tự.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Xác nhận mật khẩu mới không khớp.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("Mật khẩu mới không được trùng mật khẩu hiện tại.");
      return;
    }

    try {
      setLoading(true);

      const response = await changeMyPassword(token, {
        currentPassword,
        newPassword,
        confirmPassword,
      });

      setForm({ ...EMPTY_FORM });
      setVisible({ ...HIDDEN_FIELDS });
      setSuccess(response?.message || "Đổi mật khẩu thành công.");
    } catch (err) {
      if (err?.response?.status === 401) {
        navigate("/login");
        return;
      }

      const data = err?.response?.data;
      setError(
        data?.message ||
          data?.error ||
          "Không thể đổi mật khẩu. Vui lòng thử lại."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto w-full max-w-[480px] space-y-4 py-4"
    >
      <div className="rounded-xl bg-[#F5EFEB] px-4 py-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={18} className="text-[#587C8D]" />
          <h3 className="text-[13px] font-semibold text-[#2F416D]">
            Bảo mật tài khoản
          </h3>
        </div>
        <p className="mt-1 text-[12px] leading-5 text-[#587C8D]">
          Xác nhận mật khẩu hiện tại trước khi đặt mật khẩu mới.
          Mật khẩu mới cần có ít nhất 8 ký tự.
        </p>
      </div>

      {FIELDS.map((field) => (
        <div key={field.key}>
          <label
            htmlFor={field.key}
            className="mb-1.5 block text-[12px] font-semibold text-[#2F416D]"
          >
            {field.label}
          </label>

          <div className="relative">
            <input
              id={field.key}
              type={visible[field.key] ? "text" : "password"}
              value={form[field.key]}
              onChange={(event) =>
                handleFieldChange(field.key, event.target.value)
              }
              placeholder={field.placeholder}
              autoComplete={
                field.key === "currentPassword"
                  ? "current-password"
                  : "new-password"
              }
              className={`${inputClass} pr-11`}
              disabled={loading}
              required
            />

            <button
              type="button"
              onClick={() =>
                setVisible((prev) => ({
                  ...prev,
                  [field.key]: !prev[field.key],
                }))
              }
              disabled={loading}
              className="absolute inset-y-0 right-3 flex items-center text-[#587C8D] transition-colors hover:text-[#2F416D] disabled:opacity-50"
              aria-label={visible[field.key] ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={visible[field.key]}
            >
              {visible[field.key] ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </div>
      ))}

      {error && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 px-3 py-2 text-[12px] leading-5 text-red-700"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          role="status"
          className="rounded-lg bg-emerald-50 px-3 py-2 text-[12px] leading-5 text-emerald-700"
        >
          {success}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#587C8D] px-4 py-2.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#2F416D] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <LoaderCircle size={16} className="animate-spin" />
        ) : (
          <LockKeyhole size={16} />
        )}
        {loading ? "Đang cập nhật..." : "Đổi mật khẩu"}
      </button>
    </form>
  );
}
