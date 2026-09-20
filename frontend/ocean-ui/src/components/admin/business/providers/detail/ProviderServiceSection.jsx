import {
    ChevronRight,
    Wrench,
} from "lucide-react";

const ProviderServiceSection = ({
    services = [],
    onOpenService,
}) => {
    if (
        !Array.isArray(
            services
        ) ||
        services.length === 0
    ) {
        return (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-12 text-center">
                <Wrench
                    size={28}
                    className="mx-auto text-slate-300"
                />

                <p className="mt-2 text-sm text-slate-500">
                    Nhà cung cấp chưa có
                    dịch vụ.
                </p>
            </div>
        );
    }

    return (
        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
                <h2 className="text-sm font-semibold text-[#172033]">
                    Dịch vụ
                </h2>
            </div>

            <div className="divide-y divide-slate-100">
                {services.map(
                    (
                        service,
                        index
                    ) => (
                        <button
                            key={
                                service.serviceId ??
                                index
                            }
                            type="button"
                            onClick={() =>
                                onOpenService?.(
                                    service
                                )
                            }
                            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:bg-[#FAF8F6]"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-700">
                                    {service.name ||
                                        service.serviceName ||
                                        "Chưa cập nhật"}
                                </p>

                                <p className="mt-0.5 text-xs text-slate-400">
                                    {service.basePrice
                                        ? `${Number(
                                            service.basePrice
                                        ).toLocaleString(
                                            "vi-VN"
                                        )}đ`
                                        : "Chưa cập nhật giá"}
                                </p>
                            </div>

                            <ChevronRight
                                size={
                                    15
                                }
                                className="shrink-0 text-slate-300"
                            />
                        </button>
                    )
                )}
            </div>
        </section>
    );
};

export default ProviderServiceSection;
