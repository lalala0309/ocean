import { useEffect, useState } from "react";
import { getSimilarServices } from "../../api/RecommendationApi";
import ServiceCard from "../card/ServiceCard";


export default function SimilarServices({ serviceId }) {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadSimilarServices = async () => {
            if (!serviceId) {
                setServices([]);
                return;
            }

            try {
                setLoading(true);

                const data = await getSimilarServices(serviceId);

                console.log("SIMILAR SERVICES:", data);

                const cardItems = (data || []).map((service) => ({
                    // Giữ nguyên toàn bộ dữ liệu backend
                    ...service,

                    // Mapping cho ServiceCard
                    id: service.serviceId,
                    title: service.serviceName,

                    image: service.imageUrl
                        ? `http://localhost:8080${service.imageUrl}`
                        : "/default-service.png",

                    price:
                        service.lowestPrice != null
                            ? `${Number(service.lowestPrice).toLocaleString("vi-VN")}đ`
                            : "Liên hệ",

                    providerStatus: service.providerStatus,
                    isOpen: service.providerOpen,

                    provider: {
                        profileId: service.providerId,
                        name: service.providerName || "Nhà cung cấp",
                        avatar: service.providerAvatarUrl
                            ? service.providerAvatarUrl.startsWith("http")
                                ? service.providerAvatarUrl
                                : `http://localhost:8080${service.providerAvatarUrl}`
                            : "/avata-provider/avt.jpg",
                        status: service.providerStatus,
                        isOpen: service.providerOpen,
                    },

                    location:
                        service.addressText?.trim()
                            ? service.addressText
                            : "Đang cập nhật vị trí",
                    rating: Number(service.averageRating ?? 0),
                    reviewCount: Number(service.reviewCount ?? 0),
                    bookingCount: Number(service.bookingCount ?? 0),
                }));

                setServices(cardItems);
            } catch (error) {
                console.error("Load similar services failed:", error);
                setServices([]);
            } finally {
                setLoading(false);
            }
        };

        loadSimilarServices();
    }, [serviceId]);

    return (
        <div className="bg-white rounded-md border border-[#CBD9E6] p-6">
            <h3 className="text-base font-bold text-[#2F416D]">
                Dịch vụ tương tự
            </h3>

            {loading && (
                <p className="mt-4 text-sm text-[#587C8D]">
                    Đang tải dịch vụ tương tự...
                </p>
            )}

            {!loading && services.length === 0 && (
                <p className="mt-4 text-sm text-[#587C8D]">
                    Chưa có dịch vụ tương tự.
                </p>
            )}

            {!loading && services.length > 0 && (
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2 sm:gap-2">
                    {services.map((item) => (
                        <ServiceCard
                            key={item.serviceId}
                            item={item}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}