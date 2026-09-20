import { ArrowLeft } from "lucide-react";

import {
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import LiveTrackingMap from "../../components/map/LiveTrackingMap";

export default function ProviderLiveMapPage() {
  const navigate = useNavigate();
  const { bookingId } = useParams();

  const location = useLocation();

  const staffName =
    location.state?.staffName || "Nhân viên";

  const normalizedBookingId = Number(bookingId);

  return (
    <div className="h-[calc(100vh-80px)] p-4 flex flex-col bg-slate-50">
      <div className="mb-3 flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-base font-bold text-navy">
            Theo dõi vị trí nhân viên
          </h1>

          <p className="text-xs text-teal">
            {staffName} • Đơn hàng #{bookingId}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate(-1)}
          className="h-8 px-3 rounded-lg border border-sky bg-white text-navy text-xs font-semibold hover:bg-slate-50 transition flex items-center gap-1.5"
        >
          <ArrowLeft size={14} />
          Quay lại
        </button>
      </div>

      <div className="flex-1 min-h-0">
        {Number.isFinite(normalizedBookingId) ? (
          <LiveTrackingMap
            bookingId={normalizedBookingId}
            role="ORGANIZATION"
            moverName={staffName}
          />
        ) : (
          <div className="h-full flex items-center justify-center text-red-500 text-sm">
            Booking ID không hợp lệ.
          </div>
        )}
      </div>
    </div>
  );
}