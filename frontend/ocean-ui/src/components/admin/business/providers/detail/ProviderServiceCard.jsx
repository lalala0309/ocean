import { CalendarClock, Clock3, Star } from "lucide-react";

const BASE_URL = "http://localhost:8080";

export default function ProviderServiceCard({ service, onPress }) {
    const image = service.imageUrl?.startsWith("http") ? service.imageUrl : service.imageUrl ? `${BASE_URL}${service.imageUrl}` : "/service/dondep.jpg";
    return <button type="button" onClick={onPress} className="group overflow-hidden rounded-xl border border-sky/40 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
        <div className="h-44 overflow-hidden bg-sky/20"><img src={image} alt={service.name || service.serviceName} className="h-full w-full object-cover transition group-hover:scale-105" /></div>
        <div className="p-4"><h3 className="line-clamp-2 min-h-10 font-black text-navy">{service.name || service.serviceName}</h3><p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-teal">{service.description || "Chưa có mô tả dịch vụ."}</p><p className="mt-3 text-lg font-black text-red-500">{Number(service.price ?? service.originalMinPrice ?? 0).toLocaleString("vi-VN")}đ</p><div className="mt-3 flex flex-wrap gap-3 border-t border-sky/20 pt-3 text-xs text-teal"><span className="inline-flex items-center gap-1"><Star size={13} fill="currentColor" className="text-amber-500" /> {Number(service.ratingAvg ?? service.rating ?? 0).toFixed(1)}</span><span className="inline-flex items-center gap-1"><CalendarClock size={13} /> {service.bookingCount ?? 0} lượt đặt</span><span className="inline-flex items-center gap-1"><Clock3 size={13} /> {service.estimatedDuration || "Theo gói"}</span></div></div>
    </button>;
}
