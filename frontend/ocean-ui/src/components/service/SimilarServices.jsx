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

                    provider: {
                        profileId: service.providerId,
                        name: service.providerName || "Nhà cung cấp",
                        avatar: service.providerAvatarUrl
                            ? service.providerAvatarUrl.startsWith("http")
                                ? service.providerAvatarUrl
                                : `http://localhost:8080${service.providerAvatarUrl}`
                            : "/avata-provider/avt.jpg",
                    },

                    // Tạm thời
                    location: service.categoryName,
                    rating: "—",
                    reviewCount: 0,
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
                <p className="mt-4 text-sm text-green-600">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                        {services.map((item) => (
                            <ServiceCard
                                key={item.serviceId}
                                item={item}
                            />
                        ))}
                    </div>
                </p>
            )}
        </div>
    );
}