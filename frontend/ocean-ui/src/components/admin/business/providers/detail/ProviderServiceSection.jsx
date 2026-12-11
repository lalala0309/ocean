import { Wrench } from "lucide-react";

import AdminServiceCard from "../../services/AdminServiceCard";

const ProviderServiceSection = ({
    services = [],
    providerName = "",
    providerAvatarUrl = "",
    categories = [],
    onOpenService,
}) => {
    if (
        !Array.isArray(services) ||
        services.length === 0
    ) {
        return (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-12 text-center">
                <Wrench
                    size={28}
                    className="mx-auto text-slate-300"
                />

                <p className="mt-2 text-sm text-slate-500">
                    Nhà cung cấp chưa có dịch vụ.
                </p>
            </div>
        );
    }

    // Tên loại dịch vụ theo categoryId để card hiện đúng nhãn
    const categoryNameById = new Map(
        categories.map((category) => [
            Number(category.categoryId),
            category.name ||
                category.categoryName ||
                "",
        ]),
    );

    return (
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {services.map((service, index) => (
                <AdminServiceCard
                    key={service.serviceId ?? index}
                    service={{
                        ...service,
                        minPrice:
                            service.minPrice ??
                            service.basePrice,
                        providerName:
                            service.providerName ||
                            providerName,
                        providerAvatarUrl:
                            service.providerAvatarUrl ||
                            providerAvatarUrl,
                        categoryName:
                            service.categoryName ||
                            categoryNameById.get(
                                Number(service.categoryId),
                            ),
                    }}
                    onOpen={(item) =>
                        onOpenService?.(item)
                    }
                />
            ))}
        </div>
    );
};

export default ProviderServiceSection;