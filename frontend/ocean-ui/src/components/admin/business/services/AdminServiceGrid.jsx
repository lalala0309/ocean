import { RefreshCcw } from "lucide-react";
import AdminServiceCard from "./AdminServiceCard";

const ServiceCardSkeleton = () => (
    <div className="overflow-hidden rounded-lg border border-[#E2E8F0] bg-white">
        <div className="aspect-[16/8] animate-pulse bg-[#EAF0F5]" />
        <div className="p-2.5">
            <div className="h-3.5 w-2/3 animate-pulse rounded bg-[#EAF0F5]" />
            <div className="mt-1.5 h-3 w-full animate-pulse rounded bg-[#F0F4F7]" />
            <div className="mt-2 h-6 w-2/3 animate-pulse rounded bg-[#F0F4F7]" />
            <div className="mt-2 h-8 animate-pulse rounded bg-[#F0F4F7]" />
        </div>
    </div>
);

const AdminServiceGrid = ({
    services = [],
    loadingInitial = false,
    loadingMore = false,
    error = "",
    hasMore = false,
    loadMoreRef,
    onRetry,
    onOpenService,
}) => {
    if (loadingInitial && services.length === 0) {
        return (
            <div className="
                grid
                grid-cols-2
                gap-2
                md:grid-cols-3
                lg:grid-cols-4
                xl:grid-cols-6
            ">
                {Array.from({ length: 10 }).map((_, index) => (
                    <ServiceCardSkeleton key={index} />
                ))}
            </div>
        );
    }

    if (error && services.length === 0) {
        return (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-[#CBD9E6] bg-white px-6 text-center">
                <div>
                    <p className="text-[14px] font-medium text-[#334155]">
                        Không thể tải danh sách dịch vụ.
                    </p>
                    <p className="mt-1 text-[12px] text-[#64748B]">{error}</p>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#2F416D] px-3 text-[12px] font-medium text-white transition hover:bg-[#27385F]"
                    >
                        <RefreshCcw size={13} />
                        Thử lại
                    </button>
                </div>
            </div>
        );
    }

    if (!loadingInitial && services.length === 0) {
        return (
            <div className="flex min-h-[320px] items-center justify-center rounded-xl border border-dashed border-[#CBD9E6] bg-white px-6 text-center">
                <div>
                    <p className="text-[14px] font-medium text-[#334155]">
                        Không tìm thấy dịch vụ
                    </p>
                    <p className="mt-1 text-[12px] text-[#64748B]">
                        Thử thay đổi từ khóa, giá, khu vực hoặc bộ lọc hiện tại.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <>
            <div className="
                grid
                grid-cols-2
                gap-2
                md:grid-cols-3
                lg:grid-cols-4
                xl:grid-cols-6
            ">
                {services.map((service) => (
                    <AdminServiceCard
                        key={service.serviceId}
                        service={service}
                        onOpen={onOpenService}
                    />
                ))}
            </div>

            <div ref={loadMoreRef} className="flex min-h-20 items-center justify-center py-4">
                {loadingMore ? (
                    <div className="flex items-center gap-2 text-[11px] text-[#64748B]">
                        <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#CBD9E6] border-t-[#2F416D]" />
                        Đang tải thêm dịch vụ...
                    </div>
                ) : hasMore ? (
                    <span className="text-[10px] text-[#94A3B8]">Cuộn xuống để tải thêm</span>
                ) : (
                    <span className="text-[10px] text-[#94A3B8]">Đã hiển thị toàn bộ dịch vụ</span>
                )}
            </div>
        </>
    );
};

export default AdminServiceGrid;
