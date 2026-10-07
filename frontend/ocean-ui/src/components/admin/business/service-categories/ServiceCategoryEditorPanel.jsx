import {
    Check,
    Loader2,
    X,
} from "lucide-react";

import AutoHideScrollArea
    from "./AutoHideScrollArea";

const EMPTY_FORM = {
    name: "",
    description: "",
};

const formatCode = (id) => {
    if (!id) {
        return "Tự động tạo";
    }

    return `DV${String(id).padStart(
        2,
        "0"
    )}`;
};

const ServiceCategoryEditorPanel = ({
    mode,
    category = null,
    formData = EMPTY_FORM,
    submitting = false,
    error = "",
    onChange,
    onCancel,
    onSubmit,
}) => {
    const editing =
        mode === "EDIT";

    const safeFormData =
        formData ?? EMPTY_FORM;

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
                    {editing
                        ? "Chỉnh sửa loại hình"
                        : "Thêm loại hình"}
                </span>

                <div className="flex shrink-0 items-center gap-2">
                    <button
                        type="button"
                        disabled={submitting}
                        onClick={onCancel}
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
                            hover:bg-[#F5EFEB]
                            disabled:opacity-50
                        "
                    >
                        <X size={13} />
                        Hủy
                    </button>

                    <button
                        type="submit"
                        form="category-editor-form"
                        disabled={submitting}
                        className="
                            inline-flex
                            h-8
                            items-center
                            gap-1.5
                            rounded-lg
                            bg-[#2F416D]
                            px-3
                            text-[12px]
                            font-medium
                            text-white
                            hover:bg-[#27385F]
                            disabled:opacity-50
                        "
                    >
                        {submitting ? (
                            <Loader2
                                size={13}
                                className="animate-spin"
                            />
                        ) : (
                            <Check size={13} />
                        )}

                        {submitting
                            ? "Đang lưu"
                            : "Lưu"}
                    </button>
                </div>
            </div>

            <form
                id="category-editor-form"
                onSubmit={onSubmit}
                className="min-h-0 flex-1"
            >
                <AutoHideScrollArea
                    className="h-full"
                >
                    <div className="space-y-5 px-5 py-4">
                        {error && (
                            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-[12px] leading-5 text-red-600">
                                {error}
                            </div>
                        )}

                        <div>
                            <label className="block text-[12px] font-medium text-[#64748B]">
                                Mã loại hình
                            </label>

                            <div className="mt-2 flex h-9 items-center rounded-lg border border-[#D7E0E8] bg-[#F8FAFC] px-3 font-mono text-[13px] text-[#587C8D]">
                                {formatCode(
                                    category
                                        ?.categoryId
                                )}
                            </div>

                            {!editing && (
                                <p className="mt-1.5 text-[12px] leading-5 text-[#64748B]">
                                    Mã được hệ thống tạo tự động sau khi lưu.
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-[12px] font-medium text-[#64748B]">
                                Tên loại hình
                                <span className="ml-1 text-red-500">
                                    *
                                </span>
                            </label>

                            <input
                                autoFocus
                                value={
                                    safeFormData.name
                                }
                                onChange={(event) =>
                                    onChange({
                                        ...safeFormData,
                                        name:
                                            event
                                                .target
                                                .value,
                                    })
                                }
                                placeholder="Nhập tên loại hình kinh doanh"
                                className="
                                    mt-2
                                    h-9
                                    w-full
                                    rounded-lg
                                    border
                                    border-[#CBD9E6]
                                    bg-white
                                    px-3
                                    text-[13px]
                                    text-[#172033]
                                    outline-none
                                    placeholder:text-[#8A9CA8]
                                    focus:border-[#587C8D]
                                    focus:ring-2
                                    focus:ring-[#587C8D]/10
                                "
                            />
                        </div>

                        <div>
                            <label className="block text-[12px] font-medium text-[#64748B]">
                                Mô tả
                            </label>

                            <textarea
                                rows={6}
                                value={
                                    safeFormData.description
                                }
                                onChange={(event) =>
                                    onChange({
                                        ...safeFormData,
                                        description:
                                            event
                                                .target
                                                .value,
                                    })
                                }
                                placeholder="Nhập mô tả ngắn về loại hình kinh doanh"
                                className="
                                    mt-2
                                    w-full
                                    resize-none
                                    rounded-lg
                                    border
                                    border-[#CBD9E6]
                                    bg-white
                                    px-3
                                    py-2.5
                                    text-[13px]
                                    leading-6
                                    text-[#172033]
                                    outline-none
                                    placeholder:text-[#8A9CA8]
                                    focus:border-[#587C8D]
                                    focus:ring-2
                                    focus:ring-[#587C8D]/10
                                "
                            />
                        </div>
                    </div>
                </AutoHideScrollArea>
            </form>
        </section>
    );
};

export default ServiceCategoryEditorPanel;
