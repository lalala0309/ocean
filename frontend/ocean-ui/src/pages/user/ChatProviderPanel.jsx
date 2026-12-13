import { formatApiDateTime, parseApiTimestamp } from "../../utils/dateTime";

import {
    ArrowLeft,
    Building2,
    ChevronDown,
    ChevronLeft, ChevronRight, Download,
    Images,
    MapPin, Star,
    X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { getBookingDetail } from "../../api/BookingApi";
import { getMyChatRooms, getRoomMessagesPage } from "../../api/ChatApi";
import { getPublicProviderProfile } from "../../api/ProviderApi";
import { resolveApiUrl } from "../../utils/apiUrl";

// Map các trường bổ sung tại đây sau khi xác nhận DTO backend.
// Không sử dụng địa chỉ nhà riêng làm khu vực hoạt động.
export function mapProviderAreas(room) {
    const areas = room?.providerOperatingAreas;
    if (!Array.isArray(areas)) return [];
    return [...new Set(areas.filter(value => typeof value === "string" && value.trim()).map(value => value.trim()))];
}

export default function ChatProviderPanel({
    room: roomInput, provider: providerInput, token, userId, onClose,
    onDownload, onGoToMessage, revision,
}) {
    const navigate = useNavigate();
    const room = roomInput ?? {};
    const rawProvider = providerInput ?? {};
    const asText = (value, fallback = "") =>
        typeof value === "string" && value.trim() ? value : fallback;
    const provider = {
        name: asText(rawProvider.name, asText(room.providerName, "Nhà cung cấp")),
        avatar: asText(rawProvider.avatar),
        businessType: asText(rawProvider.businessType),
        serviceCategory: asText(rawProvider.serviceCategory),
        description: asText(rawProvider.description),
        address: asText(rawProvider.address),
    };
    const roomId = room.roomId;
    // providerId của Ocean là profileId, không phải authId hay roomId.
    const validId = (...values) => {
        for (const value of values) {
            if (typeof value !== "number" && typeof value !== "string") continue;
            const id = Number(value);
            if (Number.isSafeInteger(id) && id > 0) return id;
        }
        return null;
    };

    const directProviderId = validId(
        room.providerProfileId,
        room.providerId,
        rawProvider.profileId,
        rawProvider.providerId,
    );
    const bookingId = validId(room.bookingId);
    const [resolvedProvider, setResolvedProvider] = useState(null);
    const [openingProvider, setOpeningProvider] = useState(false);
    const [providerLinkError, setProviderLinkError] = useState("");
    const openingRef = useRef(false);
    const activeRoomRef = useRef(roomId);
    activeRoomRef.current = roomId;

    const providerId = directProviderId ?? (
        resolvedProvider?.roomId === roomId
            ? resolvedProvider?.profileId : null
    );
    const canOpenProvider = Number.isSafeInteger(providerId) && providerId > 0;

    // Tìm ID thật ngay khi mở panel, không đợi người dùng nhấn avatar.
    const [resolvingProvider, setResolvingProvider] = useState(false);

    useEffect(() => {
        if (directProviderId || !roomId) {
            setResolvingProvider(false);
            return;
        }

        let active = true;
        setResolvingProvider(true);

        async function resolveProvider() {
            try {
                let id = null;
                let orderId = bookingId;

                if (token && userId) {
                    try {
                        const response = await getMyChatRooms(token, userId);
                        const list = response?.data;
                        const freshRoom = Array.isArray(list)
                            ? list.find(item => String(item?.roomId) === String(roomId))
                            : null;

                        id = validId(freshRoom?.providerProfileId, freshRoom?.providerId);
                        orderId = validId(freshRoom?.bookingId, orderId);
                    } catch (error) {
                        console.warn("Không thể đồng bộ phòng chat:", error);
                    }
                }

                if (!id && orderId) {
                    const booking = await getBookingDetail(orderId);
                    id = validId(booking?.providerId);
                }

                if (active && id) {
                    setResolvedProvider({ roomId, profileId: id });
                }
            } catch (error) {
                console.warn("Không thể xác định nhà cung cấp:", error);
            } finally {
                if (active) setResolvingProvider(false);
            }
        }

        void resolveProvider();
        return () => { active = false; };
    }, [directProviderId, bookingId, roomId, token, userId]);

    const handleOpenProvider = async () => {
        if (openingRef.current) return;
        setProviderLinkError("");
        if (canOpenProvider) {
            navigate(`/user/provider-store/${providerId}`);
            return;
        }
        openingRef.current = true;
        setOpeningProvider(true);
        try {
            let id = null;
            if (token && userId && roomId) {
                const response = await getMyChatRooms(token, userId);
                const list = response?.data;
                const freshRoom = Array.isArray(list)
                    ? list.find(item => String(item.roomId) === String(roomId)) : null;
                id = validId(freshRoom?.providerProfileId, freshRoom?.providerId);
                const freshBookingId = validId(freshRoom?.bookingId, bookingId);
                if (!id && freshBookingId) {
                    const booking = await getBookingDetail(freshBookingId);
                    id = validId(booking?.providerId);
                }
            } else if (bookingId) {
                const booking = await getBookingDetail(bookingId);
                id = validId(booking?.providerId);
            }
            if (activeRoomRef.current !== roomId) return;
            if (!id) {
                setProviderLinkError("Phòng chat chưa có ID nhà cung cấp. Không thể mở cửa hàng.");
                console.warn("CHAT_PROVIDER_ID_MISSING", { roomId, roomType: room.roomType, providerId: room.providerId, providerProfileId: room.providerProfileId, bookingId });
                return;
            }
            setResolvedProvider({ roomId, profileId: id });
            navigate(`/user/provider-store/${id}`);
        } catch (error) {
            if (activeRoomRef.current === roomId) {
                setProviderLinkError("Không thể lấy thông tin cửa hàng. Vui lòng thử lại.");
            }
            console.error("CHAT_PROVIDER_NAVIGATION_ERROR", error);
        } finally {
            openingRef.current = false;
            setOpeningProvider(false);
        }
    };

    // ========================================================
    // ĐÁNH GIÁ NHÀ CUNG CẤP
    // ========================================================

    const [ratingData, setRatingData] = useState(null);

    const getValidRating = (value) => {
        if (value == null || value === "") return null;

        const number = Number(value);

        return Number.isFinite(number) &&
            number >= 0 &&
            number <= 5
            ? number
            : null;
    };

    const getValidCount = (value) => {
        if (value == null || value === "") return null;

        const number = Number(value);

        return Number.isSafeInteger(number) && number >= 0
            ? number
            : null;
    };

    // Dữ liệu được truyền từ ChatPage.
    const inputRating = getValidRating(rawProvider.rating);
    const inputCount = getValidCount(rawProvider.reviews);

    const hasInputRating =
        inputRating !== null && inputCount !== null;

    useEffect(() => {
        let active = true;

        setRatingData(null);

        // Không gọi lại API nếu ChatPage đã có đủ dữ liệu.
        if (!canOpenProvider || hasInputRating) return;

        const loadProviderRating = async () => {
            try {
                const response =
                    await getPublicProviderProfile(providerId);

                const profile =
                    response?.ratingAvg != null ||
                        response?.ratingCount != null
                        ? response
                        : response?.data ?? response;

                if (!active) return;

                console.log("CHAT PROVIDER RATING:", {
                    providerId,
                    profileId: profile?.profileId,
                    shopName: profile?.shopName,
                    ratingAvg: profile?.ratingAvg,
                    ratingCount: profile?.ratingCount,
                });

                setRatingData({
                    providerId,
                    rating: getValidRating(profile?.ratingAvg),
                    count: getValidCount(profile?.ratingCount),
                    failed: false,
                });

            } catch (error) {
                if (!active) return;

                console.error(
                    "LOAD PROVIDER RATING ERROR:",
                    error?.response?.status,
                    error?.message
                );

                setRatingData({
                    providerId,
                    failed: true,
                });
            }
        };

        void loadProviderRating();

        return () => {
            active = false;
        };

    }, [providerId, canOpenProvider, hasInputRating]);

    const currentRating =
        ratingData?.providerId === providerId
            ? ratingData
            : null;

    // Ưu tiên dữ liệu thực tế từ API.
    const rating =
        currentRating?.rating ??
        inputRating ??
        getValidRating(room.providerRatingAvg);

    const reviewCount =
        currentRating?.count ??
        inputCount ??
        getValidCount(room.providerRatingCount);

    // Nội dung hiển thị.
    let ratingLabel = "Chưa có dữ liệu đánh giá";

    if (reviewCount === 0) {
        ratingLabel = "Chưa có đánh giá (0 đánh giá)";

    } else if (rating !== null) {
        ratingLabel =
            `${rating.toFixed(1)}` +
            (
                reviewCount !== null
                    ? ` (${reviewCount.toLocaleString("vi-VN")} đánh giá)`
                    : ""
            );

    } else if (reviewCount !== null) {
        ratingLabel =
            `${reviewCount.toLocaleString("vi-VN")} đánh giá`;

    } else if (resolvingProvider) {
        ratingLabel = "Đang tải thông tin nhà cung cấp...";

    } else if (currentRating?.failed) {
        ratingLabel = "Không thể tải đánh giá";

    } else if (canOpenProvider && !currentRating) {
        ratingLabel = "Đang tải đánh giá...";
    }

    const [expanded, setExpanded] = useState(true);
    const [history, setHistory] = useState([]);
    const [cursor, setCursor] = useState(null);
    const [hasMore, setHasMore] = useState(true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [viewer, setViewer] = useState(null);
    const [request, setRequest] = useState(null);
    const [galleryOpen, setGalleryOpen] = useState(false);
    const [avatarFailed, setAvatarFailed] = useState(false);
    const areas = mapProviderAreas(room);
    const headerRef = useRef(null);

    useEffect(() => {
        const panel = headerRef.current?.closest("aside");
        if (panel) panel.scrollTop = 0;
    }, [galleryOpen]);

    // Mỗi lần có tin mới / thu hồi, đọc lại snapshot nếu mục ảnh đang mở.
    useEffect(() => {
        setHistory([]);
        setCursor(null);
        setHasMore(true);
        setViewer(null);
        setError("");
        setLoading(false);
        setRequest(expanded ? { before: null, preview: true } : null);
    }, [room.roomId, revision, expanded]);

    useEffect(() => {
        if (!request || !token || !userId || !roomId) return;
        const controller = new AbortController();
        let active = true;
        setLoading(true);
        setError("");
        async function load() {
            try {
                let before = request.before;
                let rows = [];
                let next = null;
                let more = false;
                const visited = new Set();

                // Tìm đủ 7 ảnh để xác định có cần nút Xem tất cả.
                // Dừng ngay khi đủ ảnh hoặc hết lịch sử.
                do {
                    visited.add(String(before));
                    const response = await getRoomMessagesPage(
                        token, room.roomId, userId,
                        before, 15, controller.signal
                    );
                    if (!active) return;

                    const page = response.data;
                    if (!Array.isArray(page?.messages)) {
                        throw new Error("Dữ liệu tin nhắn không hợp lệ.");
                    }

                    rows = [...new Map(
                        [...rows, ...page.messages.filter(m => m && m.messageId != null)].map(
                            m => [String(m.messageId), m]
                        )
                    ).values()];
                    next = page.nextBeforeMessageId ?? null;
                    more = Boolean(
                        page.hasMore && next != null &&
                        !visited.has(String(next))
                    );
                    before = next;

                    const count = rows
                        .filter(m => m.messageType === "IMAGE" && !m.isDeleted)
                        .reduce((sum, m) => sum + (Array.isArray(m.attachments) ? m.attachments : [])
                            .filter(a => typeof a?.fileUrl === "string" && a.fileUrl.trim()).length, 0);

                    if (!request.preview || count >= 7) break;
                } while (more && active);

                if (!active) return;
                setHistory(previous => {
                    const base = request.before == null ? [] : previous;
                    return [...new Map(
                        [...base, ...rows].map(m => [String(m.messageId), m])
                    ).values()];
                });
                setCursor(next);
                setHasMore(more);
            } catch (e) {
                if (active && !controller.signal.aborted) {
                    setError(asText(e?.message, "Không tải được hình ảnh."));
                }
            } finally {
                if (active) setLoading(false);
            }
        }
        void load();
        return () => { active = false; controller.abort(); };
    }, [request, token, userId, room.roomId]);

    const photos = history
        .filter(m => m.messageType === "IMAGE" && !m.isDeleted)
        .sort((a, b) =>
            (parseApiTimestamp(b.createdAt) || 0) -
            (parseApiTimestamp(a.createdAt) || 0)
        )
        .flatMap(m => (Array.isArray(m.attachments) ? m.attachments : []).filter(a => typeof a?.fileUrl === "string" && a.fileUrl.trim()).map((attachment, i) => ({
            key: `${m.messageId}-${attachment.attachmentId ?? i}`,
            attachment,
            messageId: m.messageId,
            sender: String(m.senderId) === String(userId) ? "Bạn" : (asText(m.senderName, provider.name)),
            createdAt: m.createdAt,
        })));
    const activeIndex = photos.findIndex(p => p.key === viewer);
    const photo = photos[activeIndex];

    useEffect(() => {
        if (!photo) return;
        const handler = event => {
            if (event.key === "Escape") setViewer(null);
            if (event.key === "ArrowLeft" && activeIndex > 0) setViewer(photos[activeIndex - 1].key);
            if (event.key === "ArrowRight" && activeIndex < photos.length - 1) setViewer(photos[activeIndex + 1].key);
        };
        window.addEventListener("keydown", handler);
        return () => window.removeEventListener("keydown", handler);
    }, [photo, activeIndex, photos]);

    if (!roomId) return null;

    return (
        <>
            {galleryOpen ? (
                <>
                    <div ref={headerRef} className="sticky top-0 z-10 flex shrink-0 items-center gap-2 border-b border-sky bg-white px-3 py-3">
                        <button
                            type="button"
                            onClick={() => setGalleryOpen(false)}
                            aria-label="Quay lại thông tin cuộc trò chuyện"
                            title="Quay lại"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-teal hover:bg-beige"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <h3 className="flex-1 text-sm font-bold text-navy">
                            Hình ảnh đã chia sẻ
                        </h3>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Thu gọn thông tin"
                            title="Thu gọn thông tin"
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-teal hover:bg-beige"
                        >
                            <ChevronRight size={22} />
                        </button>
                    </div>
                    <section className="space-y-3 bg-white p-3">
                        <p className="text-xs text-teal">
                            {photos.length} ảnh {hasMore ? "đã tải" : "trong cuộc trò chuyện"}
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                            {photos.map(p => (
                                <button
                                    type="button"
                                    key={p.key}
                                    onClick={() => setViewer(p.key)}
                                    className="aspect-square overflow-hidden rounded-lg bg-beige"
                                >
                                    <img
                                        src={resolveApiUrl(p.attachment.fileUrl)}
                                        alt="Ảnh đã chia sẻ"
                                        loading="lazy"
                                        className="h-full w-full object-cover"
                                    />
                                </button>
                            ))}
                        </div>
                        {loading && <p role="status" className="text-center text-xs text-teal">Đang tải hình ảnh...</p>}
                        {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                        {!loading && !error && !photos.length && !hasMore && (
                            <p className="text-center text-xs text-slate-500">Chưa có hình ảnh được chia sẻ.</p>
                        )}
                        {!loading && (hasMore || error) && (
                            <button
                                type="button"
                                onClick={() => setRequest(error ? { ...request } : { before: cursor, preview: false })}
                                className="w-full rounded-lg border border-sky p-2.5 text-xs font-semibold text-teal hover:bg-beige"
                            >
                                {error ? "Thử lại" : "Tải thêm hình ảnh"}
                            </button>
                        )}
                    </section>
                </>
            ) : (
                <>
                    <div ref={headerRef} className="
                        sticky top-0 z-10
                        flex items-center justify-between
                        border-b border-sky
                        bg-white px-4 py-3
                    ">
                        <h3 className="text-sm font-bold text-navy">
                            Thông tin cuộc trò chuyện
                        </h3>

                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Thu gọn thông tin"
                            title="Thu gọn thông tin"
                            className="
                                flex h-8 w-8
                                items-center justify-center
                                rounded-lg text-teal
                                transition-colors
                                hover:bg-beige
                                hover:text-navy
                            "
                        >
                            <ChevronRight
                                size={22}
                                strokeWidth={2}
                            />
                        </button>
                    </div>
                    <section className="border-b border-sky bg-white p-5 text-center">
                        <button
                            type="button"
                            onClick={handleOpenProvider}
                            disabled={openingProvider}
                            aria-label={`Xem cửa hàng ${provider.name}`}
                            title="Xem trang nhà cung cấp"
                            className="group mx-auto flex w-fit max-w-full flex-col items-center text-center cursor-pointer rounded-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal disabled:cursor-default"
                        >
                            {provider.avatar && !avatarFailed ? (
                                <img src={resolveApiUrl(provider.avatar)} alt={provider.name} onError={() => setAvatarFailed(true)} className="mx-auto mb-3 h-20 w-20 rounded-full border border-sky object-cover" />
                            ) : (
                                <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-full bg-teal text-xl font-bold text-white">{provider.name.charAt(0)}</div>
                            )}
                            <h3 className="font-bold text-navy group-hover:underline">{provider.name}</h3>
                        </button>
                        {openingProvider && (
                            <p role="status" className="mt-2 text-xs text-teal">Đang mở cửa hàng...</p>
                        )}
                        {providerLinkError && (
                            <p role="alert" className="mt-2 text-xs text-red-600">{providerLinkError}</p>
                        )}
                        <p className="mt-1 text-xs text-teal">{provider.businessType}</p>
                        {provider.serviceCategory && provider.serviceCategory !== "Không xác định" && <p className="mt-1 text-xs text-slate-500">{provider.serviceCategory}</p>}
                        {provider.description && <p className="mt-2 text-sm leading-relaxed text-slate-600">{provider.description}</p>}
                        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-navy">
                            <Star size={16} className="fill-amber-400 text-amber-400" />
                            {ratingLabel}
                        </div>
                    </section>
                    <section className="space-y-3 border-b border-sky p-4">
                        <h4 className="text-sm font-bold text-navy">Thông tin hoạt động</h4>
                        {room.providerType === "ORGANIZATION" && (
                            <div className="flex items-start gap-2 text-sm">
                                <Building2 size={17} className="mt-0.5 shrink-0 text-teal" />
                                <div><p className="text-xs text-teal">Địa chỉ cửa hàng</p><p className="break-words text-navy">{provider.address || "Chưa cập nhật"}</p></div>
                            </div>
                        )}
                        <div className="flex items-start gap-2 text-sm">
                            <MapPin size={17} className="mt-0.5 shrink-0 text-teal" />
                            <div><p className="text-xs text-teal">Khu vực hoạt động</p><p className="break-words text-navy">{areas.length ? areas.join(", ") : "Chưa có dữ liệu khu vực"}</p></div>
                        </div>
                    </section>
                    <section className="border-b border-sky bg-white">
                        <button type="button" onClick={() => setExpanded(v => !v)} aria-expanded={expanded} className="flex w-full items-center gap-2 p-4 text-left text-sm font-bold text-navy">
                            <Images size={18} className="text-teal" />
                            Hình ảnh đã chia sẻ
                            <ChevronDown size={16} className={`ml-auto transition-transform ${expanded ? "rotate-180" : ""}`} />
                        </button>
                        {expanded && (
                            <div className="space-y-3 px-4 pb-4">
                                <p className="text-xs text-teal">{photos.length} ảnh {hasMore ? "đã tải" : "trong cuộc trò chuyện"}</p>
                                <div className="grid grid-cols-3 gap-1.5">
                                    {photos.slice(0, 6).map(p => (
                                        <button type="button" key={p.key} onClick={() => setViewer(p.key)} className="aspect-square overflow-hidden rounded-lg bg-beige">
                                            <img src={resolveApiUrl(p.attachment.fileUrl)} alt="Ảnh đã chia sẻ" loading="lazy" className="h-full w-full object-cover" />
                                        </button>
                                    ))}
                                </div>
                                {!loading && !error && !photos.length && !hasMore && <p className="text-center text-xs text-slate-500">Chưa có hình ảnh được chia sẻ.</p>}
                                {photos.length > 6 && (
                                    <button
                                        type="button"
                                        onClick={() => setGalleryOpen(true)}
                                        className="w-full rounded-lg bg-beige p-2.5 text-sm font-semibold text-teal hover:bg-sky/30"
                                    >
                                        Xem tất cả
                                    </button>
                                )}
                                {loading && <p role="status" className="text-center text-xs text-teal">Đang tải lịch sử...</p>}
                                {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
                                {!loading && error && (
                                    <button type="button" onClick={() => setRequest({ ...request })} className="w-full rounded-lg border border-sky p-2 text-xs font-semibold text-teal">
                                        Thử lại
                                    </button>
                                )}
                            </div>
                        )}
                    </section>
                </>
            )}
            {photo && createPortal(
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Xem hình ảnh"
                    style={{ zIndex: 99999 }}
                    className="fixed inset-0 flex flex-col bg-black/95 text-white"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) {
                            setViewer(null);
                        }
                    }}
                >
                    <div className="relative z-20 flex shrink-0 items-center justify-between gap-3 border-b border-white/20 px-4 py-3">
                        <span className="text-sm font-semibold">
                            Hình ảnh đã chia sẻ
                        </span>
                        <button
                            type="button"
                            onClick={() => setViewer(null)}
                            aria-label="Đóng ảnh"
                            className="flex shrink-0 items-center gap-2 rounded-lg bg-white/20 px-3 py-2 text-sm font-semibold text-white hover:bg-white/30"
                        >
                            <X size={20} />
                            Đóng
                        </button>
                    </div>

                    <div className="flex min-h-0 flex-1 items-center justify-center gap-2 overflow-hidden p-3">
                        <button type="button" disabled={activeIndex === 0} onClick={() => setViewer(photos[activeIndex - 1].key)} aria-label="Ảnh trước" className="shrink-0 p-2 disabled:opacity-30"><ChevronLeft /></button>
                        <img src={resolveApiUrl(photo.attachment.fileUrl)} alt="Hình ảnh cuộc trò chuyện" className="max-h-full min-w-0 max-w-[80%] object-contain" />
                        <button type="button" disabled={activeIndex >= photos.length - 1} onClick={() => setViewer(photos[activeIndex + 1].key)} aria-label="Ảnh sau" className="shrink-0 p-2 disabled:opacity-30"><ChevronRight /></button>
                    </div>

                    <div className="relative z-20 shrink-0 border-t border-white/20 p-3 text-center">
                        <p className="text-sm">{photo.sender} · {formatApiDateTime(photo.createdAt)} · {activeIndex + 1}/{photos.length}</p>
                        <div className="mt-3 flex flex-wrap justify-center gap-2">
                            <button type="button" onClick={() => onDownload?.(photo.attachment)} className="flex items-center gap-2 rounded-lg bg-white/15 px-3 py-2 text-sm"><Download size={16} /> Tải xuống</button>
                            <button type="button" onClick={() => { setViewer(null); onGoToMessage?.(photo.messageId); }} className="rounded-lg bg-white/15 px-3 py-2 text-sm">Đi đến tin nhắn</button>
                            <button type="button" onClick={() => setViewer(null)} className="rounded-lg bg-white/20 px-3 py-2 text-sm">Đóng ảnh</button>
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </>
    );
}
