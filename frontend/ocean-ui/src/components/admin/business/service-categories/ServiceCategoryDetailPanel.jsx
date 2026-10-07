import {
    AlertTriangle,
    Edit2,
    Trash2,
    X,
} from "lucide-react";

import {
    useEffect,
    useState,
} from "react";

const formatCode = (id) =>
    `DV${String(id).padStart(
        2,
        "0"
    )}`;

const ServiceCategoryDetailPanel = ({
    category,
    deleting = false,
    deleteError = "",
    onEdit,
    onDelete,
}) => {
    const [
        deleteMode,
        setDeleteMode,
    ] = useState("IDLE");

    useEffect(() => {
        setDeleteMode("IDLE");
    }, [category.categoryId]);

    const partnerCount =
        Number(
            category.partnerCount ??
                0
        );

    const handleRequestDelete =
        () => {
            if (partnerCount > 0) {
                setDeleteMode(
                    "BLOCKED"
                );
                return;
            }

            setDeleteMode(
                "CONFIRM"
            );
        };

    return (
        <section className="flex h-full min-w-0 flex-col bg-white">
            <div
                className="
                    flex
                    min-h-[50px]
                    shrink-0
                    items-center
                    justify-between
                    gap-3
                    border-b
                    border-[#D7E0E8]
                    bg-[#F8FAFC]
                    px-4
                "
            >
                <span className="truncate text-[13px] font-semibold text-[#2F416D]">
                    Thông tin loại hình
                </span>

                <div className="flex shrink-0 items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() =>
                            onEdit(category)
                        }
                        className="
                            inline-flex
                            h-8
                            items-center
                            gap-1.5
                            rounded-lg
                            border
                            border-[#CBD9E6]
                            bg-white
                            px-2.5
                            text-[12px]
                            font-medium
                            text-[#2F416D]
                            transition
                            hover:bg-[#F5EFEB]
                        "
                    >
                        <Edit2 size={13} />
                        Sửa
                    </button>

                    <button
                        type="button"
                        onClick={
                            handleRequestDelete
                        }
                        className="
                            inline-flex
                            h-8
                            items-center
                            gap-1.5
                            rounded-lg
                            border
                            border-red-200
                            bg-white
                            px-2.5
                            text-[12px]
                            font-medium
                            text-red-600
                            transition
                            hover:bg-red-50
                        "
                    >
                        <Trash2 size={13} />
                        Xóa
                    </button>
                </div>
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">
                <div className="divide-y divide-[#E2E8F0]">
                    <div className="px-5 py-4">
                        <p className="text-[12px] font-medium text-[#64748B]">
                            Mã loại hình
                        </p>

                        <p className="mt-1.5 font-mono text-[13px] font-semibold text-[#2F416D]">
                            {formatCode(
                                category.categoryId
                            )}
                        </p>
                    </div>

                    <div className="px-5 py-4">
                        <p className="text-[12px] font-medium text-[#64748B]">
                            Tên loại hình
                        </p>

                        <p className="mt-1.5 text-[13px] font-semibold leading-5 text-[#172033]">
                            {category.name}
                        </p>
                    </div>

                    <div className="px-5 py-4">
                        <p className="text-[12px] font-medium text-[#64748B]">
                            Mô tả
                        </p>

                        <p className="mt-1.5 whitespace-pre-wrap text-[13px] font-normal leading-6 text-[#334155]">
                            {category.description
                                ?.trim()
                                ? category.description
                                : "Chưa có mô tả cho loại hình này."}
                        </p>
                    </div>
                </div>

                {(deleteMode ===
                    "BLOCKED" ||
                    deleteMode ===
                        "CONFIRM" ||
                    deleteError) && (
                    <div className="mx-4 mt-4 overflow-hidden rounded-lg border border-red-200 bg-red-50">
                        {deleteMode ===
                            "BLOCKED" && (
                            <div className="flex gap-3 p-3.5">
                                <AlertTriangle
                                    size={17}
                                    className="mt-0.5 shrink-0 text-red-500"
                                />

                                <div className="min-w-0 flex-1">
                                    <p className="text-[13px] font-semibold text-red-700">
                                        Không thể xóa loại hình
                                    </p>

                                    <p className="mt-1 text-[12px] leading-5 text-red-600">
                                        Loại hình này đang có{" "}
                                        {partnerCount} nhà cung cấp sử dụng.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    aria-label="Đóng thông báo"
                                    onClick={() =>
                                        setDeleteMode(
                                            "IDLE"
                                        )
                                    }
                                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-red-400 hover:bg-red-100 hover:text-red-700"
                                >
                                    <X size={14} />
                                </button>
                            </div>
                        )}

                        {deleteMode ===
                            "CONFIRM" && (
                            <div className="p-3.5">
                                <div className="flex gap-3">
                                    <AlertTriangle
                                        size={17}
                                        className="mt-0.5 shrink-0 text-red-500"
                                    />

                                    <div>
                                        <p className="text-[13px] font-semibold text-red-700">
                                            Xóa loại hình này?
                                        </p>

                                        <p className="mt-1 text-[12px] leading-5 text-red-600">
                                            Thao tác này không thể hoàn tác.
                                        </p>
                                    </div>
                                </div>

                                <div className="mt-3.5 flex justify-end gap-2">
                                    <button
                                        type="button"
                                        disabled={
                                            deleting
                                        }
                                        onClick={() =>
                                            setDeleteMode(
                                                "IDLE"
                                            )
                                        }
                                        className="
                                            h-8
                                            rounded-lg
                                            border
                                            border-[#CBD9E6]
                                            bg-white
                                            px-3
                                            text-[12px]
                                            font-medium
                                            text-[#2F416D]
                                            hover:bg-[#F5EFEB]
                                            disabled:opacity-50
                                        "
                                    >
                                        Hủy
                                    </button>

                                    <button
                                        type="button"
                                        disabled={
                                            deleting
                                        }
                                        onClick={() =>
                                            onDelete(
                                                category
                                            )
                                        }
                                        className="
                                            h-8
                                            rounded-lg
                                            bg-red-600
                                            px-3
                                            text-[12px]
                                            font-medium
                                            text-white
                                            hover:bg-red-700
                                            disabled:opacity-50
                                        "
                                    >
                                        {deleting
                                            ? "Đang xóa..."
                                            : "Xác nhận xóa"}
                                    </button>
                                </div>
                            </div>
                        )}

                        {deleteError && (
                            <div className="border-t border-red-200 px-3.5 py-2.5 text-[12px] text-red-600">
                                {deleteError}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
};

export default ServiceCategoryDetailPanel;
