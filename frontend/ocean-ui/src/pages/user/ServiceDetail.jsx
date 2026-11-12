import {
    ArrowLeft,
    Award,
    ChevronLeft, ChevronRight,
    Clock,
    CornerDownRight,
    CreditCard,
    FileText,
    Heart,
    ListOrdered,
    MapPin,
    MessageCircle,
    MessageSquare,
    ShieldCheck,
    Star,
    Store,
    ThumbsUp,
    User,
    X
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import apiClient from "../../api/apiClient";
import { getInstantAvailability } from "../../api/BookingApi";
import { createStoreCustomerRoom } from "../../api/ChatApi";
import { addFavoriteService, getFavoriteServices, removeFavoriteService } from "../../api/favoriteApi";
import {
    getProviderCurrentOpenStatus,
    getPublicProviderProfile
} from "../../api/ProviderApi";
import { recordServiceView } from "../../api/RecommendationApi";
import {
    getReviewsByServiceId, markReviewHelpful,
    unmarkReviewHelpful
} from "../../api/ReviewApi";
import { getPackagesByService, getServiceById } from "../../api/ServiceApi";
import SimilarServices from "../../components/service/SimilarServices";
import { useAuth } from "../../context/AuthContext";
import { resolveApiUrl } from "../../utils/apiUrl";


/** Tra địa danh hành chính theo mã xã/phường từ Area API. */
const getAddressByCommuneCode = async (communeCode) => {
    if (!communeCode) {
        return null;
    }

    const response = await apiClient.get(
        `/api/areas/address/${communeCode}`
    );

    return response.data || null;
};

/** Ghép xã/phường và tỉnh/thành thành chuỗi địa điểm. */
const buildProviderAreaLocation = (address) => {
    const communeName =
        address?.commune?.name?.trim();

    const provinceName =
        address?.province?.name?.trim();

    const location = [
        communeName,
        provinceName
    ]
        .filter(Boolean)
        .join(", ");

    return location || "Đang cập nhật khu vực";
};
// Bộ dữ liệu chi tiết cho Dịch vụ Spa & Chăm sóc thú cưng (Đã thêm phản hồi từ Shop)
/** Dữ liệu mẫu cũ được giữ để tương thích với các chỗ tham chiếu hiện tại; không dùng làm nguồn thống kê thực. */
const MOCK_PET_SERVICE = {
    id: 4,
    title: "Spa & Chăm sóc thú cưng, tắm sấy cắt tỉa lông trọn gói chuyên nghiệp tại nhà",
    location: "Phường Ninh Kiều, Thành phố Cần Thơ",
    price: "180.000đ",
    oldPrice: "220.000đ",
    rating: 4.8, // Điều chỉnh nhẹ để có đánh giá nhiều sao khác nhau cho trực quan
    reviewCount: 214,
    soldCount: "1.2k",
    image: "/service/service.jpg",
    subImages: [
        "/service/service1.jpg",
        "/service/service2.jpg",
        "/service/service3.jpg",
        "/service/service4.jpg"
    ],
    badge: "",
    discountPercent: "18%",
    description: "Dịch vụ làm đẹp cho hoàng thượng và boss yêu ngay tại không gian quen thuộc của nhà bạn, giảm thiểu tối đa stress sợ hãi khi phải di chuyển. Quy trình chuẩn 5 bước: Khám da/lông sơ bộ, Tắm xả dưỡng lông mềm mượt bằng sữa tắm nhập khẩu cao cấp, Sấy đánh bông khử mùi, Vệ sinh tai/cắt mài móng an toàn, và Cắt tỉa tạo kiểu theo yêu cầu. Đội ngũ chuyên viên (Groomer) chuẩn chứng chỉ quốc tế, am hiểu tâm lý động vật.",
    options: [
        { id: "pet-opt-1", name: "Gói Thú Cưng Nhỏ (Dưới 5kg) - Tắm sấy + Vệ sinh cơ bản", priceDiff: 0 },
        { id: "pet-opt-2", name: "Gói Thú Cưng Vừa (5kg - 12kg) - Tắm sấy + Cắt móng vặt lông tai", priceDiff: 60000 },
        { id: "pet-opt-3", name: "Combo Toàn Diện (Mọi kích cỡ) - Spa trọn gói + Cắt tỉa tạo kiểu thẩm mỹ", priceDiff: 140000 }
    ],
    provider: {
        name: "PetCare Center Việt Nam",
        avatar: "/avata-provider/avt.jpg",
        verified: true,
        status: "Nhà cung ứng dịch vụ Xuất Sắc 2026",
        responseRate: "99%",
        Joined: "2 năm trước"
    },
    reviews: [
        { id: 1, user: "Nguyễn Minh Thư", rating: 5, date: "30 phút trước", variant: "Combo Toàn Diện (Mọi kích cỡ)", comment: "Bé cún nhà mình cực kỳ nhát người lạ mà bạn nhân viên kiên nhẫn dỗ ngọt xỉu. Tắm xong thơm phức, lông cắt tỉa tròn trịa như cục bông gòn. Đáng đồng tiền bát gạo lắm ạ!", images: ["https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=300&q=80", "https://images.unsplash.com/photo-1537151625747-7ae87041ee99?w=300&q=80"], reply: "PetCare xin chào bạn Minh Thư ạ! Cảm ơn bạn rất nhiều vì đã tin tưởng giao phó bé cún cho tụi mình chăm sóc. Lần sau cần tạo kiểu xịn mịn cứ nhắn tụi mình nha!" },
        { id: 2, user: "Phạm Hoàng Long", rating: 5, date: "Hôm qua", variant: "Gói Thú Cưng Nhỏ (Dưới 5kg)", comment: "Hoàng thượng nhà tôi mọi khi đi tiệm là cào cấu dữ dội, nay làm tại nhà quen thuộc nên ngoan ngoãn hẳn. Groomer mang đầy đủ máy sấy chuyên dụng, dọn dẹp sạch sẽ lông rụng trước khi về.", images: ["https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=300&q=80"], reply: "Cảm ơn anh Long đã đánh giá 5 sao cho dịch vụ tại nhà của PetCare ạ. Việc làm quen tại không gian quen thuộc sẽ giúp hoàng thượng bớt stress tối đa đó ạ!" },
        { id: 3, user: "Vũ Hải Yến", rating: 4, date: "3 ngày trước", variant: "Combo Toàn Diện (Mọi kích cỡ)", comment: "Đã đặt lịch lần thứ 3 ở PetCare. Tay nghề cắt tỉa của các bạn rất ổn định, form mặt tròn siêu xinh. Tuy nhiên hôm nay nhân viên đến hơi muộn 10 phút do tắc đường.", images: [], reply: "PetCare thành thật xin lỗi chị Yến về sự cố trễ giờ này ạ! Do khung giờ cao điểm đường phố Cần Thơ hơi kẹt xe một chút. Shop sẽ rút kinh nghiệm đi sớm hơn trong các lịch đặt tới ạ!" },
        { id: 4, user: "Đỗ Tuấn Kiệt", rating: 5, date: "1 tuần trước", variant: "Gói Thú Cưng Vừa (5kg - 12kg)", comment: "Dịch vụ tiện lợi cho người bận rộn. Giá quá hời, nhân viên lịch sự, chu đáo.", images: ["https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=300&q=80"], reply: "" },
        { id: 5, user: "Trần Mai Chi", rating: 3, date: "2 tuần trước", variant: "Gói Thú Cưng Nhỏ (Dưới 5kg)", comment: "Sữa tắm thơm mùi phấn dịu nhẹ giữ mùi lâu, cắt móng khéo. Tuy nhiên sấy lông chưa được bông lắm.", images: [], reply: "Dạ PetCare chân thành ghi nhận góp ý từ chị Chi ạ. Lần tới tụi em sẽ chú ý tăng cường đánh bông kỹ hơn cho bé nhé." },
        { id: 6, user: "Lê Hoàng Nam", rating: 5, date: "3 tuần trước", variant: "Gói Thú Cưng Vừa (5kg - 12kg)", comment: "Groomer làm việc rất chuyên nghiệp, nhẹ nhàng với thú cưng.", images: [], reply: "" }
    ]
};
/** Che tên người dùng khi cần bảo vệ riêng tư. */
const maskName = (name) => {
    if (!name) return "K******";
    return name.split(" ").map(w => w.length === 0 ? "" : w[0] + "*".repeat(w.length - 1)).join(" ");
};

/** Định dạng ngày đánh giá theo tiếng Việt. */
const formatReviewDate = (date) => {
    if (!date) return "";

    return new Date(date).toLocaleDateString("vi-VN", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

/** Rút gọn số lượt đặt hoặc đánh giá theo nghìn/triệu. */
const formatCount = (value) => {
    const count = Number(value ?? 0);

    if (count >= 1_000_000) {
        const result = count / 1_000_000;
        return `${result.toFixed(Number.isInteger(result) ? 0 : 1)}tr`;
    }

    if (count >= 1_000) {
        const result = count / 1_000;
        return `${result.toFixed(Number.isInteger(result) ? 0 : 1)}k`;
    }

    return count.toLocaleString("vi-VN");
};


/** Đọc thời điểm kết thúc ưu đãi từ dữ liệu gói. */
const getDiscountEndAt = (pkg) => {
    const rawValue =
        pkg?.discountEndAt ??
        pkg?.discountEndsAt ??
        pkg?.discountEndDate ??
        pkg?.discountEndTime ??
        pkg?.promotionEndAt ??
        pkg?.endAt ??
        null;

    if (!rawValue) {
        return null;
    }

    const endAt = new Date(rawValue);
    return Number.isNaN(endAt.getTime())
        ? null
        : endAt;
};

/** Tính chuỗi đếm ngược đến thời điểm hết hạn khuyến mãi. */
const formatDiscountRemainingTime = (
    endAt,
    currentTime
) => {
    if (!endAt) {
        return null;
    }

    const remainingMilliseconds =
        endAt.getTime() -
        currentTime.getTime();

    if (remainingMilliseconds <= 0) {
        return "Đã kết thúc";
    }

    const totalSeconds = Math.floor(
        remainingMilliseconds / 1000
    );

    const days = Math.floor(
        totalSeconds / 86400
    );

    const hours = Math.floor(
        (totalSeconds % 86400) / 3600
    );

    const minutes = Math.floor(
        (totalSeconds % 3600) / 60
    );

    const seconds =
        totalSeconds % 60;

    if (days > 0) {
        return `${days} ngày ${String(hours).padStart(
            2,
            "0"
        )}:${String(minutes).padStart(
            2,
            "0"
        )}:${String(seconds).padStart(
            2,
            "0"
        )}`;
    }

    return `${String(hours).padStart(
        2,
        "0"
    )}:${String(minutes).padStart(
        2,
        "0"
    )}:${String(seconds).padStart(
        2,
        "0"
    )}`;
};

/** Chọn màu sao đầy/khuyết theo điểm trung bình. */
const getStarClassName = (star, rating) => {
    if (rating >= star) {
        return "fill-amber-500 text-amber-500";
    }

    if (rating >= star - 0.5) {
        return "fill-amber-300 text-amber-400";
    }

    return "text-[#CBD9E6]";
};

export default function ServiceDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const service = MOCK_PET_SERVICE;
    // Chi tiết dịch vụ trả về từ backend.
    const [serviceDetail, setServiceDetail] = useState(null);
    // Đường dẫn ảnh dịch vụ đang hiển thị chính.
    const [activeImg, setActiveImg] = useState("");
    // Ghi chú khách muốn gửi khi đặt dịch vụ.
    const [note, setNote] = useState("");
    // Trạng thái yêu thích của khách.
    const [isLiked, setIsLiked] = useState(false);
    // Danh sách gói dịch vụ lấy từ API.
    const [packages, setPackages] = useState([]);
    // ID gói dịch vụ đang chọn.
    const [selectedOpt, setSelectedOpt] = useState(null);
    // Hồ sơ nhà cung cấp của dịch vụ.
    const [provider, setProvider] = useState(null);
    // Trạng thái mở cửa thực tế của nhà cung cấp tổ chức.
    const [providerCurrentOpen, setProviderCurrentOpen] = useState(null);

    // Kết quả khả dụng Đặt ngay đối với Provider cá nhân.
    const [instantAvailability, setInstantAvailability] = useState(null);
    // Cờ đang gọi API kiểm tra Đặt ngay.
    const [instantAvailabilityLoading, setInstantAvailabilityLoading] = useState(false);
    // Cờ chặn nhấn Đặt ngay nhiều lần.
    const [instantBookingSubmitting, setInstantBookingSubmitting] = useState(false);

    // Khu vực hỗ trợ được hiển thị theo dữ liệu địa giới Provider.
    const [
        providerAreaLocation,
        setProviderAreaLocation
    ] = useState("Đang cập nhật khu vực");
    // Danh sách đánh giá thật tải từ API.
    const [reviews, setReviews] = useState([]);
    // Thời gian hiện tại để cập nhật đếm ngược ưu đãi.
    // Thời điểm hiện tại, cập nhật để chạy đồng hồ đếm ngược ưu đãi.
    const [currentTime, setCurrentTime] = useState(
        () => new Date()
    );
    const { user, token } = useAuth();

    // Effect: Cuộn lên đầu trang khi mở chi tiết.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    // Effect: Cập nhật đồng hồ phục vụ đếm ngược ưu đãi.
    useEffect(() => {
        const timerId = window.setInterval(() => {
            setCurrentTime(new Date());
        }, 1000);

        return () => {
            window.clearInterval(timerId);
        };
    }, []);

    // load dữ liệu theo id
    // Effect: Nạp dữ liệu dịch vụ khi ID hoặc người dùng đổi.
    useEffect(() => {
        /** Tải dữ liệu thật của dịch vụ, gói, Provider và ghi tín hiệu lượt xem. */
        const fetchService = async () => {
            try {
                const data = await getServiceById(id);
                console.log("SERVICE STATISTICS", {
                    bookingCount: data.bookingCount,
                    ratingCount: data.ratingCount,
                    ratingSum: data.ratingSum,
                    ratingAvg: data.ratingAvg,
                    rating1Count: data.rating1Count,
                    rating2Count: data.rating2Count,
                    rating3Count: data.rating3Count,
                    rating4Count: data.rating4Count,
                    rating5Count: data.rating5Count,
                });

                setServiceDetail(data);

                /*
                * Chỉ ghi nhận VIEW khi:
                * - tải dịch vụ thành công;
                * - người dùng đã đăng nhập;
                * - có userId;
                * - có serviceId hợp lệ.
                *
                * Backend chịu trách nhiệm chống trùng 30 phút.
                */
                const currentUserId =
                    user?.authId ??
                    localStorage.getItem("authId");

                const viewedServiceId =
                    data?.serviceId ??
                    id;

                if (
                    currentUserId &&
                    viewedServiceId
                ) {
                    try {
                        const viewResult =
                            await recordServiceView(
                                currentUserId,
                                viewedServiceId
                            );

                        console.log(
                            "RECORD SERVICE VIEW:",
                            viewResult
                        );
                    } catch (viewError) {
                        /*
                        * VIEW lỗi không được làm hỏng
                        * việc hiển thị trang chi tiết.
                        */
                        console.error(
                            "Record service view failed:",
                            viewError
                        );
                    }
                }

                if (data.providerId) {
                    const providerData =
                        await getPublicProviderProfile(
                            data.providerId
                        );

                    setProvider(providerData);

                    if (providerData?.communeCode) {
                        try {
                            const address =
                                await getAddressByCommuneCode(
                                    providerData.communeCode
                                );

                            setProviderAreaLocation(
                                buildProviderAreaLocation(
                                    address
                                )
                            );
                        } catch (areaError) {
                            console.error(
                                "Load provider area failed",
                                areaError
                            );

                            setProviderAreaLocation(
                                "Đang cập nhật khu vực"
                            );
                        }
                    } else {
                        setProviderAreaLocation(
                            "Đang cập nhật khu vực"
                        );
                    }
                }

                if (data.imageUrl) {
                    setActiveImg(resolveApiUrl(data.imageUrl));
                }

                // load package
                const packageData = await getPackagesByService(id);

                const packageList = Array.isArray(packageData)
                    ? packageData
                    : [];

                setPackages(packageList);

                if (packageList.length > 0) {
                    setSelectedOpt(packageList[0].packageId);
                }

            } catch (err) {
                console.error("Load service detail failed", err);
            }
        };

        if (id) {
            fetchService();
        }
    }, [id, user?.authId]);

    // Effect: Kiểm tra trạng thái mở cửa của Provider tổ chức theo chu kỳ.
    useEffect(() => {
        if (
            provider?.providerType !== "ORGANIZATION" ||
            !provider?.userId
        ) {
            setProviderCurrentOpen(null);
            return;
        }

        let cancelled = false;

        /** Tải trạng thái đang mở của Provider tổ chức. */
        const loadCurrentOpen = async () => {
            try {
                const data =
                    await getProviderCurrentOpenStatus(
                        provider.userId
                    );
                console.log("PROVIDER OPEN API:", data);
                console.log("PROVIDER TYPE:", provider.providerType);
                console.log("PROVIDER USER ID:", provider.userId);
                if (!cancelled) {
                    setProviderCurrentOpen(
                        data === true || data === "true"
                    );
                }
            } catch (error) {
                console.error(
                    "Load provider current open failed:",
                    error
                );

                if (!cancelled) {
                    setProviderCurrentOpen(null);
                }
            }
        };

        loadCurrentOpen();

        const intervalId = window.setInterval(
            loadCurrentOpen,
            30000
        );

        return () => {
            cancelled = true;
            window.clearInterval(intervalId);
        };
    }, [
        provider?.providerType,
        provider?.userId,
    ]);


    // Thời lượng gói đang được khách chọn.
    // Dùng để kiểm tra lịch SCHEDULED trước khi Đặt ngay.
    const selectedInstantDuration = Number(
        packages.find(
            (pkg) =>
                Number(pkg.packageId) === Number(selectedOpt)
        )?.durationMinutes
    );

    // =========================================================
    // KIỂM TRA PROVIDER CÁ NHÂN ĐANG BẬN
    // =========================================================


    // Effect: Theo dõi lịch bận Provider cá nhân và tự làm mới kết quả.
    useEffect(() => {
        const providerId = serviceDetail?.providerId;

        const isIndividual =
            String(provider?.providerType || "").toUpperCase() ===
            "INDIVIDUAL";

        if (!providerId || !isIndividual) {
            setInstantAvailability(null);
            setInstantAvailabilityLoading(false);
            return;
        }

        // Chưa có thời lượng hợp lệ thì không mở nút Đặt ngay.
        if (
            !Number.isInteger(selectedInstantDuration) ||
            selectedInstantDuration <= 0
        ) {
            setInstantAvailability(null);
            setInstantAvailabilityLoading(false);
            return;
        }

        let active = true;
        let requestVersion = 0;

        /** Lấy tình trạng nhận đơn tức thời, chống phản hồi bất đồng bộ cũ. */
        const refreshAvailability = async () => {
            const currentRequest = ++requestVersion;

            try {
                const response = await getInstantAvailability(
                    providerId,
                    selectedInstantDuration
                );

                if (!active || currentRequest !== requestVersion) {
                    return;
                }

                if (typeof response?.available === "boolean") {
                    setInstantAvailability({
                        ...response,
                        durationMinutes: selectedInstantDuration,
                    });
                } else {
                    setInstantAvailability({
                        available: false,
                        durationMinutes: selectedInstantDuration,
                        reason:
                            "Chưa xác định được trạng thái nhà cung cấp.",
                    });
                }
            } catch (error) {
                if (!active || currentRequest !== requestVersion) {
                    return;
                }

                console.error(
                    "INSTANT AVAILABILITY ERROR:",
                    error
                );

                setInstantAvailability({
                    available: false,
                    durationMinutes: selectedInstantDuration,
                    reason:
                        "Không thể kiểm tra trạng thái nhà cung cấp. Vui lòng thử lại sau.",
                });
            } finally {
                if (active && currentRequest === requestVersion) {
                    setInstantAvailabilityLoading(false);
                }
            }
        };

        // Kiểm tra ngay khi mở trang hoặc đổi gói.
        setInstantAvailability(null);
        setInstantAvailabilityLoading(true);
        refreshAvailability();

        // Kiểm tra định kỳ.
        const intervalId = window.setInterval(
            refreshAvailability,
            15000
        );

        // Kiểm tra khi quay lại tab trình duyệt.
        /** Cập nhật lại lịch bận khi người dùng quay lại tab. */
        const handleFocus = () => {
            refreshAvailability();
        };

        window.addEventListener("focus", handleFocus);

        return () => {
            active = false;
            requestVersion++;

            window.clearInterval(intervalId);
            window.removeEventListener("focus", handleFocus);
        };
    }, [
        serviceDetail?.providerId,
        provider?.providerType,
        selectedInstantDuration,
    ]);

    // Effect: Tải trạng thái yêu thích của dịch vụ.
    useEffect(() => {
        /** Kiểm tra dịch vụ đã được khách lưu yêu thích hay chưa. */
        const loadFavoriteStatus = async () => {
            try {
                const data = await getFavoriteServices();

                const liked = data.some(
                    (item) => Number(item.serviceId) === Number(id)
                );

                setIsLiked(liked);
            } catch (error) {
                console.error("Load favorite status failed:", error);
            }
        };

        if (id) {
            loadFavoriteStatus();
        }
    }, [id]);


    // Effect: Tải đánh giá và bình luận.
    useEffect(() => {
        /** Tải đánh giá thật cho dịch vụ. */
        const loadReviews = async () => {
            try {
                const token = localStorage.getItem("token");
                const userId = localStorage.getItem("authId");
                const data = await getReviewsByServiceId(token, id, userId);
                setReviews(data || []);
            } catch (error) {
                console.error("Load reviews failed:", error);
                setReviews([]);
            }
        };

        if (id) {
            loadReviews();
        }
    }, [id]);


    // STATE ĐỂ PHÓNG TO HÌNH ẢNH ĐÁNH GIÁ (LIGHTBOX)
    // Ảnh đánh giá đang được phóng to.
    const [previewImage, setPreviewImage] = useState(null);

    // QUẢN LÝ BỘ LỌC ĐÁNH GIÁ (NÂNG CẤP CHUẨN SHOPEE)
    // Các giá trị: all, 5star, 4star, 3star, 2star, 1star, hasImage, hasContent
    // Bộ lọc đánh giá đang chọn.
    const [activeFilter, setActiveFilter] = useState("all");

    // Xử lý logic lọc dữ liệu đánh giá
    const filteredReviews = reviews.filter((rev) => {
        const reviewRating = Number(rev.rating ?? 0);

        if (activeFilter.endsWith("star")) {
            const selectedRating = Number(
                activeFilter.replace("star", "")
            );

            return reviewRating === selectedRating;
        }

        if (activeFilter === "hasImage") {
            return Array.isArray(rev.imageUrls)
                && rev.imageUrls.length > 0;
        }

        if (activeFilter === "hasContent") {
            return Boolean(
                rev.comment && rev.comment.trim().length > 0
            );
        }

        return true;
    });

    const reviewRatingCounts = {
        1: reviews.filter((review) => Number(review.rating) === 1).length,
        2: reviews.filter((review) => Number(review.rating) === 2).length,
        3: reviews.filter((review) => Number(review.rating) === 3).length,
        4: reviews.filter((review) => Number(review.rating) === 4).length,
        5: reviews.filter((review) => Number(review.rating) === 5).length,
    };

    const reviewsWithImageCount = reviews.filter(
        (review) =>
            Array.isArray(review.imageUrls)
            && review.imageUrls.length > 0
    ).length;

    const reviewsWithContentCount = reviews.filter(
        (review) =>
            typeof review.comment === "string"
            && review.comment.trim().length > 0
    ).length;


    /** Bật/tắt đánh dấu đánh giá hữu ích. */
    const handleToggleReviewHelpful = async (review) => {
        try {
            const token = localStorage.getItem("token");
            const userId = localStorage.getItem("authId");

            let updatedReview;

            if (review.helpfulByCurrentUser) {
                updatedReview = await unmarkReviewHelpful(token, review.reviewId, userId);
            } else {
                updatedReview = await markReviewHelpful(token, review.reviewId, userId);
            }

            setReviews(prev =>
                prev.map(item =>
                    item.reviewId === updatedReview.reviewId ? updatedReview : item
                )
            );
        } catch (error) {
            console.error("Toggle review helpful failed:", error);
            alert(error.response?.data?.message || "Không thể thao tác đánh giá này");
        }
    };

    // Xử lý phân trang cho danh sách đã lọc (3 đánh giá trên 1 trang)
    // Trang đang hiển thị trong danh sách đánh giá.
    const [currentPage, setCurrentPage] = useState(1);
    const reviewsPerPage = 3;
    const indexOfLastReview = currentPage * reviewsPerPage;
    const indexOfFirstReview = indexOfLastReview - reviewsPerPage;
    const currentReviews = filteredReviews.slice(indexOfFirstReview, indexOfLastReview);
    const totalPages = Math.ceil(filteredReviews.length / reviewsPerPage) || 1;

    // Reset trang về 1 khi đổi bộ lọc
    /** Đổi bộ lọc đánh giá và quay về trang đầu. */
    const handleFilterChange = (filterType) => {
        setActiveFilter(filterType);
        setCurrentPage(1);
    };

    const selectedPackage =
        packages.find(
            (p) => Number(p.packageId) === Number(selectedOpt)
        );

    const selectedDiscountEndAt =
        getDiscountEndAt(selectedPackage);

    const discountRemainingText =
        formatDiscountRemainingTime(
            selectedDiscountEndAt,
            currentTime
        );

    const isDiscountExpired =
        selectedDiscountEndAt != null &&
        selectedDiscountEndAt.getTime() <=
        currentTime.getTime();

    const originalPrice = Number(
        selectedPackage?.originalPrice
        ?? selectedPackage?.basePrice
        ?? 0
    );

    const discountedPrice = Number(
        selectedPackage?.discountedPrice
        ?? selectedPackage?.basePrice
        ?? 0
    );

    const hasDiscount =
        Boolean(selectedPackage?.hasDiscount)
        && originalPrice > discountedPrice
        && !isDiscountExpired;

    const ratingAvg =
        Number(serviceDetail?.ratingAvg ?? 0);

    const ratingCount =
        Number(serviceDetail?.ratingCount ?? 0);

    const bookingCount =
        Number(serviceDetail?.bookingCount ?? 0);

    const formattedFinalPrice =
        `${discountedPrice.toLocaleString("vi-VN")}đ`;
    const bookingData = {
        serviceId: serviceDetail?.serviceId,
        serviceName: serviceDetail?.name,
        serviceImage: activeImg,

        providerId: serviceDetail?.providerId,
        providerName: provider?.shopName,
        // Dữ liệu cần cho Customer kiểm tra lịch đặt trước.
        providerType: provider?.providerType,
        providerUserId: provider?.userId,

        providerStatus: provider?.status,
        isOpen: provider?.isOpen,

        packageId: selectedPackage?.packageId,
        packageName: selectedPackage?.name,
        packageDescription: selectedPackage?.description,

        packagePrice: originalPrice,
        finalPrice: discountedPrice,

        hasDiscount,

        discountScope:
            selectedPackage?.discountScope ?? null,

        discountType:
            selectedPackage?.discountType ?? null,

        discountValue:
            Number(selectedPackage?.discountValue ?? 0),

        discountAmount:
            Number(selectedPackage?.discountAmount ?? 0),

        serviceCategoryName:
            serviceDetail?.categoryName
            ?? serviceDetail?.name
            ?? "Dịch vụ",

        durationMinutes:
            selectedPackage?.durationMinutes,

        note,
    };

    console.log("BOOKING DATA", bookingData);
    console.log("SERVICE DETAIL", serviceDetail);
    console.log("SELECTED PACKAGE", selectedPackage);

    const isProviderSuspended =
        provider?.status === "SUSPENDED";

    const isCheckingProviderAvailability =
        provider?.providerType === "ORGANIZATION" &&
        providerCurrentOpen === null;

    const isProviderClosed =
        provider?.providerType === "ORGANIZATION"
            ? providerCurrentOpen === false
            : provider?.isOpen === false;

    // Chỉ dùng để khóa điều hướng vào BookingPage.
    // Không khóa đặt lịch chỉ vì ngoài giờ mở cửa.
    const isProviderUnavailable = isProviderSuspended;



    // =========================================================
    // ĐIỀU KIỆN KHÓA NÚT ĐẶT NGAY
    // =========================================================

    const isIndividualProvider =
        String(provider?.providerType || "").toUpperCase() ===
        "INDIVIDUAL";


    const isInstantAvailabilityBlocked =
        isIndividualProvider &&
        (
            instantAvailabilityLoading ||
            !Number.isInteger(selectedInstantDuration) ||
            selectedInstantDuration <= 0 ||
            instantAvailability?.available !== true ||
            instantAvailability?.durationMinutes !== selectedInstantDuration
        );

    const isInstantBookingDisabled =
        isProviderUnavailable ||
        !serviceDetail?.serviceId ||
        !selectedPackage?.packageId ||
        (Boolean(serviceDetail?.providerId) && !provider) ||
        isInstantAvailabilityBlocked ||
        instantBookingSubmitting;

    // =========================================================
    // XỬ LÝ KHI KHÁCH NHẤN ĐẶT NGAY
    // =========================================================

    /** Kiểm tra lại lịch bận trước khi mở trang đặt dịch vụ. */
    const handleBookInstant = async () => {
        if (isInstantBookingDisabled) {
            return;
        }

        try {
            setInstantBookingSubmitting(true);

            // Kiểm tra lần cuối trước khi chuyển trang.
            if (isIndividualProvider) {
                const latest = await getInstantAvailability(
                    serviceDetail.providerId,
                    selectedInstantDuration
                );

                if (latest?.available !== true) {
                    setInstantAvailability({
                        available: false,
                        reason:
                            latest?.reason ||
                            "Nhà cung cấp hiện không thể nhận đơn Đặt ngay.",
                    });

                    return;
                }

                setInstantAvailability({
                    ...latest,
                    durationMinutes: selectedInstantDuration,
                });
            }

            // Giữ nguyên điều hướng hiện tại.
            navigate(
                `/user/booking/${serviceDetail.serviceId}`,
                {
                    // Cửa hàng tổ chức ngoài giờ: chuyển sang đặt lịch trước.
                    // BookingPage và backend vẫn phải xác minh khả dụng.
                    state: {
                        ...bookingData,
                        initialBookingType: isProviderClosed
                            ? "SCHEDULED"
                            : "INSTANT",
                    },
                }
            );
        } catch (error) {
            console.error(
                "CHECK INSTANT BOOKING ERROR:",
                error
            );

            if (isIndividualProvider) {
                setInstantAvailability({
                    available: false,
                    reason:
                        "Không thể kiểm tra trạng thái nhà cung cấp. Vui lòng thử lại sau.",
                });
            }
        } finally {
            setInstantBookingSubmitting(false);
        }
    };

    /** Thêm hoặc xóa dịch vụ trong danh sách yêu thích. */
    const handleToggleFavorite = async () => {
        try {
            if (isLiked) {
                await removeFavoriteService(id);
                setIsLiked(false);
            } else {
                await addFavoriteService(id);
                setIsLiked(true);
            }
        } catch (error) {
            console.error("Toggle favorite failed:", error);
        }
    };


    /** Tạo/mở phòng trò chuyện giữa khách và nhà cung cấp. */
    const handleChatNow = async () => {
        try {
            if (!user?.authId || !token) {
                navigate("/login");
                return;
            }

            if (!serviceDetail?.providerId) {
                alert("Không tìm thấy nhà cung cấp.");
                return;
            }

            const res = await createStoreCustomerRoom(token, {
                providerId: serviceDetail.providerId,
                customerId: user.authId,
            });

            navigate("/user/chat", {
                state: {
                    openedRoomId: res.data.roomId,
                },
            });
        } catch (error) {
            console.error("Open chat failed:", error);
            alert("Không thể mở đoạn chat.");
        }
    };

    return (
        <div className="min-h-screen bg-[#F5EFEB] text-[#2F416D] pb-12px select-none">

            {/* 1. STICKY TOP HEADER */}
            <div className="bg-white border-b border-[#CBD9E6] sticky top-0 z-30 shadow-sm">
                <div className="max-w-7xl mx-auto h-12 px-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => navigate(-1)}
                            className="p-2 hover:bg-[#F5EFEB] rounded-full text-[#587C8D] transition-colors"
                        >
                            <ArrowLeft size={20} />
                        </button>
                        <div className="flex items-center gap-2">
                            <span className="text-[#2F416D] font-black text-xl tracking-wider">Ocean</span>
                            <span className="text-[#CBD9E6] text-sm">|</span>
                            <span className="font-semibold text-sm text-[#587C8D]">Chi tiết dịch vụ</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 2. MAIN LAYOUT */}
            <main className="max-w-7xl mx-auto pt-2 space-y-2 px-8">

                {/* === KHỐI TỔNG QUAN DỊCH VỤ TRÊN CÙNG === */}
                <div className="bg-white rounded-md p-6 border border-[#CBD9E6] shadow-xs">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                        {/* Bên trái: Ảnh sản phẩm & Chia sẻ */}
                        <div className="lg:col-span-4 space-y-4">
                            <div className="w-full aspect-square bg-[#F5EFEB] rounded-md overflow-hidden relative border border-[#CBD9E6]">
                                <img src={activeImg} alt={serviceDetail?.name} className="w-full h-full object-cover" />
                                <div className="absolute top-2 left-2 bg-[#2F416D] text-white text-[10px] font-bold px-2 py-0.5 rounded-xs uppercase">
                                    {service.badge}
                                </div>
                            </div>

                            {/* Hàng ảnh phụ */}
                            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                                {(serviceDetail?.images || []).map((img) => {
                                    const imageUrl = resolveApiUrl(img.imageUrl);

                                    return (
                                        <button
                                            key={img.imageId}
                                            onMouseEnter={() => setActiveImg(imageUrl)}
                                            onClick={() => setActiveImg(imageUrl)}
                                            className={`w-16 h-16 rounded-md overflow-hidden border-2 shrink-0 transition-all ${activeImg === imageUrl
                                                ? "border-[#2F416D]"
                                                : "border-transparent hover:border-[#587C8D]"
                                                }`}
                                        >
                                            <img
                                                src={imageUrl}
                                                alt=""
                                                className="w-full h-full object-cover"
                                            />
                                        </button>
                                    );
                                })}
                            </div>

                        </div>

                        {/* Bên phải: Tên, Đánh giá, Giá & Cấu hình dịch vụ */}
                        <div className="lg:col-span-8 flex flex-col justify-between space-y-5">
                            <div className="space-y-4">
                                <h1 className="text-lg sm:text-xl font-bold text-[#2F416D] leading-snug">
                                    {serviceDetail?.name}
                                </h1>

                                {/* Thanh thông số Đánh Giá / Số lượng bán */}
                                <div className="flex flex-wrap items-center gap-4 text-xs text-[#587C8D] pb-1">
                                    <div className="flex items-center gap-1 border-r border-[#CBD9E6] pr-4">
                                        <span className="text-amber-500 font-bold text-sm underline">
                                            {ratingAvg.toFixed(1)}
                                        </span>

                                        <div className="flex">
                                            {[1, 2, 3, 4, 5].map((star) => (
                                                <Star
                                                    key={star}
                                                    size={13}
                                                    className={getStarClassName(star, ratingAvg)}
                                                />
                                            ))}
                                        </div>
                                    </div>

                                    <div className="border-r border-[#CBD9E6] pr-4">
                                        <span className="text-black font-semibold underline">
                                            {formatCount(ratingCount)}
                                        </span>{" "}
                                        Đánh Giá
                                    </div>

                                    <div>
                                        <span className="text-black font-semibold">
                                            {formatCount(bookingCount)}
                                        </span>{" "}
                                        Lượt Đã Đặt
                                    </div>
                                </div>

                                {/* Khung hiển thị giá */}
                                <div className="flex items-center gap-3">
                                    {hasDiscount && (
                                        <span className="text-sm text-[#587C8D] line-through">
                                            {originalPrice.toLocaleString("vi-VN")}đ
                                        </span>
                                    )}

                                    <span className="text-red-500 text-2xl sm:text-3xl font-bold">
                                        {formattedFinalPrice}
                                    </span>

                                    {hasDiscount && (
                                        <span className="rounded bg-red-500 px-2 py-1 text-[10px] font-bold text-white">
                                            {selectedPackage?.discountType === "PERCENT"
                                                ? `-${Number(selectedPackage.discountValue)}%`
                                                : `-${Number(
                                                    selectedPackage.discountAmount
                                                ).toLocaleString("vi-VN")}đ`}
                                        </span>
                                    )}
                                </div>

                                {hasDiscount &&
                                    selectedDiscountEndAt &&
                                    discountRemainingText && (
                                        <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs">
                                            <Clock
                                                size={15}
                                                className="shrink-0 text-red-500"
                                            />

                                            <span className="text-[#587C8D]">
                                                Ưu đãi kết thúc sau:
                                            </span>

                                            <strong className="font-bold tabular-nums text-red-500">
                                                {discountRemainingText}
                                            </strong>

                                            <span className="ml-auto text-[10px] text-[#587C8D]">
                                                Hết hạn lúc{" "}
                                                {selectedDiscountEndAt.toLocaleString(
                                                    "vi-VN",
                                                    {
                                                        day: "2-digit",
                                                        month: "2-digit",
                                                        year: "numeric",
                                                        hour: "2-digit",
                                                        minute: "2-digit"
                                                    }
                                                )}
                                            </span>
                                        </div>
                                    )}

                                {/* Hỗ trợ khu vực & Cam kết */}
                                <div className="space-y-2 text-xs py-1 border-b border-[#F5EFEB] pb-4">
                                    <div className="flex items-center gap-2 text-[#2F416D]">
                                        <MapPin size={15} className="text-[#587C8D]" />
                                        <span className="text-[#587C8D]">Khu vực hỗ trợ: </span>
                                        <strong className="text-[#2F416D] font-semibold">
                                            {providerAreaLocation}
                                        </strong>
                                    </div>

                                </div>

                                {/* CHỌN PHÂN LOẠI CƠ CẤU GÓI */}
                                <div className="space-y-2 pt-2">
                                    <label className="block text-xs font-bold text-black-600 uppercase">Chọn gói dịch vụ</label>
                                    <div className="flex flex-col gap-1">
                                        {packages.map((pkg, index) => (
                                            <div
                                                key={pkg.packageId}
                                                onClick={() => setSelectedOpt(pkg.packageId)}
                                                className={`grid grid-cols-12 items-center cursor-pointer border border-[#CBD9E6] rounded transition-all
                                                ${Number(selectedOpt) === Number(pkg.packageId)
                                                        ? "bg-[#F5EFEB]"
                                                        : "hover:bg-gray-50"
                                                    }
                                                ${index !== packages.length - 1 ? "border border-[#CBD9E6]" : ""}
                                                `}
                                            >
                                                <div className="col-span-7 p-3">
                                                    <div className="font-semibold text-sm text-[#2F416D]">
                                                        {pkg.name}
                                                    </div>

                                                    {pkg.description && (
                                                        <div className="text-xs text-[#587C8D] mt-1">
                                                            {pkg.description}
                                                        </div>
                                                    )}

                                                    <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[10px] text-[#587C8D]">
                                                        <span className="flex items-center gap-1">
                                                            <Star
                                                                size={11}
                                                                className="fill-amber-400 text-amber-400"
                                                            />
                                                            {Number(pkg.ratingAvg ?? 0).toFixed(1)}
                                                        </span>

                                                        <span>
                                                            {formatCount(pkg.ratingCount)} đánh giá
                                                        </span>

                                                        <span>
                                                            {formatCount(pkg.bookingCount)} lượt đặt
                                                        </span>
                                                    </div>
                                                </div>

                                                <div className="col-span-2 text-center text-xs text-[#587C8D]">
                                                    {pkg.durationMinutes} phút
                                                </div>
                                                <div className="col-span-3 pr-3 text-right">
                                                    {pkg.hasDiscount
                                                        && Number(pkg.discountedPrice) < Number(pkg.basePrice) ? (
                                                        <div>
                                                            <div className="text-[11px] text-[#587C8D] line-through">
                                                                {Number(pkg.basePrice).toLocaleString("vi-VN")}đ
                                                            </div>

                                                            <div className="font-bold text-red-500">
                                                                {Number(pkg.discountedPrice).toLocaleString("vi-VN")}đ
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div className="font-bold text-red-500">
                                                            {Number(pkg.basePrice).toLocaleString("vi-VN")}đ
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* GHI CHÚ CHO NHÀ CUNG CẤP */}
                                <div className="space-y-1 pt-2">
                                    <label className="flex items-center gap-1 text-[11px] font-bold text-[#587C8D] uppercase">
                                        <FileText size={13} /> Ghi chú
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        placeholder="Ghi chú của bạn nếu có ..."
                                        className="w-full px-2.5 py-2 bg-white border border-[#CBD9E6] rounded-md text-xs focus:outline-none focus:border-[#2F416D] text-[#2F416D] resize-none placeholder-[#CBD9E6]"
                                    />
                                </div>

                            </div>


                            {/* NÚT THAO TÁC MUA HÀNG */}
                            <div className="pt-4 border-t border-dashed border-[#CBD9E6] flex flex-wrap items-center justify-between gap-4">

                                {/* Tổng thanh toán */}
                                <div className="flex items-baseline gap-1.5">
                                    <span className="text-xs font-medium text-[#587C8D]">
                                        Tổng thanh toán:
                                    </span>

                                    <div className="text-right">
                                        {hasDiscount && (
                                            <div className="text-xs text-[#587C8D] line-through">
                                                {originalPrice.toLocaleString("vi-VN")}đ
                                            </div>
                                        )}

                                        <span className="text-2xl font-black text-red-500">
                                            {formattedFinalPrice}
                                        </span>
                                    </div>
                                </div>

                                {/* Các nút thao tác */}
                                <div className="flex items-center gap-3 w-full sm:w-auto">

                                    {/* Nút yêu thích - giữ nguyên */}
                                    <button
                                        onClick={handleToggleFavorite}
                                        className={`flex-1 sm:flex-none px-5 py-3 border font-bold text-xs rounded-md flex items-center justify-center gap-2 transition-all active:scale-98 ${isLiked
                                            ? "bg-red-50 border-red-300 text-red-500"
                                            : "bg-[#F5EFEB] hover:bg-[#CBD9E6] text-[#2F416D] border-black/30"
                                            }`}
                                    >
                                        <Heart
                                            size={15}
                                            className={
                                                isLiked
                                                    ? "fill-red-500 text-red-500"
                                                    : ""
                                            }
                                        />

                                        {isLiked ? "Đã yêu thích" : "Thêm yêu thích"}
                                    </button>

                                    {/* Nút Đặt ngay */}
                                    <button
                                        type="button"
                                        disabled={isInstantBookingDisabled}
                                        onClick={handleBookInstant}
                                        className={`
                                            flex-1 sm:flex-none
                                            px-8 py-3
                                            font-bold text-xs
                                            rounded-md
                                            flex items-center justify-center gap-2
                                            transition-all shadow-xs
                                            ${isInstantBookingDisabled
                                                ? "bg-gray-300 text-gray-500 cursor-not-allowed shadow-none"
                                                : "bg-[#2F416D] hover:bg-[#2F416D]/90 text-white active:scale-98"
                                            }
                                        `}
                                    >
                                        <CreditCard size={15} />

                                        {isProviderSuspended
                                            ? "Tạm ngừng hoạt động"
                                            : instantBookingSubmitting
                                                ? "Đang kiểm tra..."
                                                : isIndividualProvider &&
                                                    instantAvailabilityLoading
                                                    ? "Đang kiểm tra..."
                                                    : "Đặt Lịch Ngay"}
                                    </button>
                                </div>

                                {/* Thông báo lý do khi Provider cá nhân không khả dụng */}
                                {isIndividualProvider &&
                                    instantAvailability?.available === false &&
                                    !isProviderUnavailable && (
                                        <div className="w-full text-right">
                                            <p
                                                role="status"
                                                className="text-[11px] font-medium text-amber-700"
                                            >
                                                {instantAvailability.reason ||
                                                    "Nhà cung cấp hiện đang bận, chưa thể nhận đơn Đặt ngay."}
                                            </p>
                                        </div>
                                    )}
                            </div>

                        </div>

                    </div>
                </div>

                {/* === KHỐI BÊN DƯỚI: THÔNG TIN SHOP + CHI TIẾT & ĐÁNH GIÁ === */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">

                    {/* KHỐI TRÁI (RỘNG 8 CỘT): CHI TIẾT DỊCH VỤ & PHẢN HỒI KHÁCH HÀNG */}
                    <div className="lg:col-span-8 space-y-2">
                        {/* Chi tiết mô tả dịch vụ */}
                        <div className="bg-white rounded-md p-6 border border-[#CBD9E6] shadow-xs space-y-4">
                            <h3 className="text-base font-bold bg-[#F5EFEB] p-3 text-[#2F416D] rounded-sm border-l-4 border-[#2F416D]">
                                Mô tả chi tiết dịch vụ
                            </h3>

                            {serviceDetail ? (
                                <div className="text-xs sm:text-sm text-[#2F416D] leading-relaxed space-y-6 px-1">

                                    {/* Mô tả */}
                                    {serviceDetail.description && (
                                        <div>
                                            <p className="text-[#2F416D]/90 whitespace-pre-line">
                                                {serviceDetail.description}
                                            </p>
                                        </div>
                                    )}

                                    {/* Quy trình */}
                                    {serviceDetail.steps && (
                                        <div>
                                            <h4 className="text-xs font-bold text-[#2F416D] uppercase flex items-center gap-1.5">
                                                <ListOrdered size={13} className="text-[#587C8D]" />
                                                Quy trình thực hiện
                                            </h4>

                                            <div className="flex gap-2.5 py-2 items-start text-sm whitespace-pre-line">
                                                {serviceDetail.steps}
                                            </div>
                                        </div>
                                    )}

                                    {/* Điều kiện */}
                                    {serviceDetail.condition && (
                                        <div className="">
                                            <h4 className="text-xs font-bold text-[#2F416D] uppercase flex items-center gap-1.5">
                                                <FileText size={13} className="text-[#587C8D]" />
                                                Điều kiện áp dụng
                                            </h4>

                                            <div className="p-2 text-sm whitespace-pre-line">
                                                {serviceDetail.condition}
                                            </div>
                                        </div>
                                    )}

                                    {/* Chính sách */}
                                    {serviceDetail.policy && (
                                        <div>
                                            <h4 className="text-xs font-bold text-[#2F416D] uppercase flex items-center gap-1.5">
                                                <ShieldCheck size={13} className="text-[#587C8D]" />
                                                Chính sách bảo hành dịch vụ
                                            </h4>

                                            <div className="p-2 whitespace-pre-line text-sm">
                                                {serviceDetail.policy}
                                            </div>
                                        </div>
                                    )}

                                    {/* Ghi chú */}
                                    {serviceDetail.notes && (
                                        <div className="bg-[#F5EFEB] border border-[#CBD9E6] p-4 rounded-md space-y-1.5 text-sm text-[#2F416D]">
                                            <h4 className="font-bold text-[#2F416D] mb-1">
                                                Lưu ý sử dụng dịch vụ
                                            </h4>

                                            <div className="space-y-1">
                                                {serviceDetail.notes.split("\n").map((line, index) => (
                                                    line.trim() && (
                                                        <div key={index} className="flex gap-2">
                                                            <span>•</span>
                                                            <span>{line}</span>
                                                        </div>
                                                    )
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <div className="py-10 text-center text-sm text-[#587C8D]">
                                    Đang tải thông tin dịch vụ...
                                </div>
                            )}
                        </div>
                        {/* ĐÁNH GIÁ & BÌNH LUẬN KHÁCH HÀNG (CẬP NHẬT CHUẨN SHOPEE) */}
                        <div className="bg-white rounded-md p-6 border border-[#CBD9E6] shadow-xs space-y-6">
                            <h3 className="text-xs font-bold text-[#2F416D] uppercase flex items-center gap-1.5">
                                <MessageSquare size={14} className="text-[#587C8D]" />
                                <span>
                                    Đánh giá của khách hàng ({formatCount(ratingCount)})
                                </span>
                            </h3>

                            {/* BẢNG THỐNG KÊ VÀ BỘ LỌC CHUẨN SHOPEE */}
                            <div className="bg-[#FCDAD1]/20 border border-teal/20 p-5 rounded-md grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                                {/* Tổng sao điểm số bên trái */}
                                <div className="md:col-span-3 text-center md:border-r border-[#FCDAD1] md:pr-4">
                                    <div className="text-3xl font-black text-red-500">
                                        {ratingAvg.toFixed(1)}
                                        <span className="text-sm font-medium text-[#587C8D]">
                                            {" "}trên 5
                                        </span>
                                    </div>

                                    <div className="flex justify-center mt-1">
                                        {[1, 2, 3, 4, 5].map((star) => (
                                            <Star
                                                key={star}
                                                size={15}
                                                className={getStarClassName(star, ratingAvg)}
                                            />
                                        ))}
                                    </div>

                                </div>

                                {/* Các tab bộ lọc linh hoạt chuẩn */}
                                <div className="md:col-span-9 flex flex-wrap gap-2">
                                    <button
                                        onClick={() => handleFilterChange("all")}
                                        className={`px-3 py-1.5 rounded-sm border text-xs transition-all ${activeFilter === "all" ? "bg-teal/40 border-[#CBD9E6] text-black font-semibold" : "bg-white border-[#CBD9E6] text-[#2F416D] hover:border-red-500"}`}
                                    >
                                        Tất Cả ({reviews.length})
                                    </button>
                                    {[5, 4, 3, 2, 1].map((star) => (
                                        <button
                                            key={star}
                                            onClick={() => handleFilterChange(`${star}star`)}
                                            className={`px-3 py-1.5 rounded-sm border text-xs transition-all ${activeFilter === `${star}star` ? "bg-red-500 border-red-500 text-white font-semibold" : "bg-white border-[#CBD9E6] text-[#2F416D] hover:border-red-500"}`}
                                        >
                                            {star} Sao ({reviewRatingCounts[star]})
                                        </button>
                                    ))}
                                    <button
                                        onClick={() => handleFilterChange("hasImage")}
                                        className={`px-3 py-1.5 rounded-sm border text-xs transition-all ${activeFilter === "hasImage" ? "bg-red-500 border-red-500 text-white font-semibold" : "bg-white border-[#CBD9E6] text-[#2F416D] hover:border-red-500"}`}
                                    >
                                        Có Hình Ảnh ({reviewsWithImageCount})
                                    </button>
                                    <button
                                        onClick={() => handleFilterChange("hasContent")}
                                        className={`px-3 py-1.5 rounded-sm border text-xs transition-all ${activeFilter === "hasContent" ? "bg-red-500 border-red-500 text-white font-semibold" : "bg-white border-[#CBD9E6] text-[#2F416D] hover:border-red-500"}`}
                                    >
                                        Có Bình Luận ({reviewsWithContentCount})
                                    </button>
                                </div>
                            </div>

                            {/* Danh sách bình luận kết quả sau khi lọc */}
                            <div className="space-y-6 pt-2">
                                {currentReviews.length === 0 ? (
                                    <div className="text-center py-8 text-xs text-[#587C8D] font-medium bg-[#F5EFEB]/30 rounded-md border border-dashed border-[#CBD9E6]">
                                        Không tìm thấy đánh giá nào phù hợp với bộ lọc hiện tại.
                                    </div>
                                ) : (
                                    currentReviews.map((rev) => (
                                        <div key={rev.reviewId} className="border-b border-[#CBD9E6]/40 pb-6 last:border-0 last:pb-0 text-xs flex flex-col gap-3">

                                            {/* Phần thông tin của User */}
                                            <div className="flex gap-3">
                                                <div className="w-9 h-9 rounded-full bg-[#CBD9E6] text-[#587C8D] flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                                                    <User size={18} />
                                                </div>

                                                <div className="flex-1 space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <span className="font-bold text-[#2F416D] text-[13px]">
                                                            {rev.displayName || "Khách hàng ẩn danh"}
                                                        </span>

                                                        <span className="text-[10px] text-[#587C8D]">
                                                            {formatReviewDate(rev.createdAt)}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <div className="flex text-amber-500">
                                                            {[...Array(rev.rating)].map((_, i) => <Star key={i} size={11} className="fill-amber-500 text-amber-500" />)}
                                                            {[...Array(5 - rev.rating)].map((_, i) => <Star key={i} size={11} className="text-[#CBD9E6]" />)}
                                                        </div>
                                                        <span className="text-[#CBD9E6]">|</span>
                                                        <span className="text-[10px] text-[#587C8D]">Phân loại: <span className="text-[#2F416D] font-semibold">{rev.variant}</span></span>
                                                    </div>

                                                    <p className="text-[#2F416D]/90 text-sm leading-relaxed pt-1">
                                                        {rev.comment}
                                                    </p>

                                                    {/* Hiển thị hình ảnh từ đánh giá khách */}
                                                    {(rev.images || rev.imageUrls || []).length > 0 && (
                                                        <div className="flex flex-wrap gap-2 pt-2">
                                                            {(rev.images || rev.imageUrls || []).map((imgUrl, imgIdx) => (
                                                                <div
                                                                    key={imgIdx}
                                                                    onClick={() => setPreviewImage(imgUrl.startsWith("http") ? imgUrl : resolveApiUrl(imgUrl))}
                                                                    className="w-20 h-20 rounded-sm overflow-hidden border border-[#CBD9E6] bg-[#F5EFEB] hover:border-red-500 transition-all cursor-zoom-in shrink-0"
                                                                >
                                                                    <img
                                                                        src={imgUrl.startsWith("http") ? imgUrl : resolveApiUrl(imgUrl)}
                                                                        alt="Review"
                                                                        className="w-full h-full object-cover"
                                                                    />
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}
                                                    <button
                                                        onClick={() => handleToggleReviewHelpful(rev)}
                                                        disabled={Number(rev.userId) === Number(localStorage.getItem("authId"))}
                                                        className={`mt-2 flex items-center gap-1 text-[11px] font-semibold transition-colors ${rev.helpfulByCurrentUser
                                                            ? "text-blue-600"
                                                            : "text-[#587C8D] hover:text-blue-600"
                                                            } disabled:opacity-40 disabled:cursor-not-allowed`}
                                                    >
                                                        <ThumbsUp
                                                            size={14}
                                                            className={rev.helpfulByCurrentUser ? "fill-current" : ""}
                                                        />

                                                        <span>
                                                            {rev.helpfulByCurrentUser ? "Hữu ích" : "Hữu ích"}
                                                        </span>

                                                        <span>({rev.helpfulCount || 0})</span>
                                                    </button>
                                                </div>
                                            </div>

                                            {/* PHẢN HỒI TỪ NHÀ CUNG CẤP (SHOP PHẢN HỒI) */}
                                            {rev.reply && (
                                                <div className="ml-12 bg-[#F5EFEB] border-l-2 border-[#2F416D] p-3 rounded-r-md space-y-1">
                                                    <div className="flex items-center justify-between">
                                                        <div className="flex items-center gap-1.5 text-xs font-bold text-[#2F416D]">
                                                            <CornerDownRight size={14} className="text-[#587C8D]" />
                                                            Phản hồi của nhà cung cấp
                                                        </div>

                                                        {rev.replyAt && (
                                                            <span className="text-[10px] text-[#587C8D]">
                                                                {new Date(rev.replyAt).toLocaleDateString("vi-VN")}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <p className="text-[#587C8D] text-xs leading-relaxed pl-5">
                                                        {rev.reply}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>

                            {/* Điều hướng phân trang đánh giá */}
                            {totalPages > 1 && (
                                <div className="flex items-center justify-end gap-2 border-t border-[#F5EFEB] pt-4">
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                        disabled={currentPage === 1}
                                        className="p-1.5 rounded-md border border-[#CBD9E6] hover:bg-[#F5EFEB] text-[#587C8D] disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                                    >
                                        <ChevronLeft size={16} />
                                    </button>
                                    <span className="text-xs font-bold text-[#2F416D] px-1">
                                        {currentPage} / {totalPages}
                                    </span>
                                    <button
                                        onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                        disabled={currentPage === totalPages}
                                        className="p-1.5 rounded-md border border-[#CBD9E6] hover:bg-[#F5EFEB] text-[#587C8D] disabled:opacity-40 disabled:hover:bg-transparent transition-colors"
                                    >
                                        <ChevronRight size={16} />
                                    </button>
                                </div>
                            )}
                        </div>

                    </div>

                    {/* THÔNG TIN ĐỐI TÁC SHOP */}
                    <div className="lg:col-span-4 bg-white rounded-md p-5 border border-[#CBD9E6] shadow-xs space-y-4 sticky top-16">
                        <div className="flex items-center gap-3 border-b border-[#F5EFEB] pb-4">
                            <div className="relative shrink-0">
                                <img src={
                                    provider?.avatarUrl
                                        ? resolveApiUrl(provider.avatarUrl)
                                        : "/default-avatar.png"
                                }
                                    alt={provider?.businessName} className="w-12 h-12 rounded-full object-cover border border-[#CBD9E6]" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-sm text-black truncate"> {provider?.shopName || "Nhà cung cấp"}</h4>
                                <p className="text-[11px] text-black/60 mt-0.5 truncate"> {provider?.description || "Chưa có mô tả"}</p>
                            </div>
                        </div>

                        {/* Thống kê nhà cung cấp */}
                        <div className="space-y-3 text-xs text-[#587C8D]">
                            <div className="flex justify-between">
                                <span>Đánh Giá Shop:</span>
                                <span className="text-[#2F416D] font-semibold">4.9 / 5.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Phản Hồi Chat:</span>
                                <span className="text-[#2F416D] font-semibold">{service.provider.responseRate}</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Thời Gian Gắn Bó:</span>
                                <span className="text-[#2F416D] font-semibold">{service.provider.Joined}</span>
                            </div>
                            <div className="pt-2 border-t border-[#F5EFEB] text-[#587C8D] flex items-start gap-1.5">
                                <Award size={14} className="text-black/60 shrink-0 mt-0.5" />
                                <div>
                                    <span className="block text-[11px] text-black/60 font-medium">Danh hiệu:</span>
                                    <span className="text-black font-semibold">{service.provider.status}</span>
                                </div>
                            </div>
                        </div>

                        {/* KHU VỰC NÚT ĐIỀU HƯỚNG MỚI BỔ SUNG CHO SHOP */}
                        <div className="pt-3 border-t border-dashed border-[#CBD9E6] grid grid-cols-2 gap-2">
                            <button
                                onClick={handleChatNow}
                                className="px-3 py-2 border border-[#2F416D] text-[#2F416D] hover:bg-[#F5EFEB] rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-colors active:scale-98"
                            >
                                <MessageCircle size={14} />
                                Chat Ngay
                            </button>
                            <button
                                onClick={() => navigate(`/user/provider-store/${serviceDetail.providerId}`)}
                                className="px-3 py-2 bg-[#2F416D] text-white hover:bg-[#2F416D]/90 rounded-md font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-xs active:scale-98"
                            >
                                <Store size={14} />
                                Xem thêm
                            </button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 items-start">
                    {/* mô tả, đánh giá, provider */}
                </div>

                <SimilarServices serviceId={serviceDetail?.serviceId} />

            </main>

            {/* LIGHTBOX MODAL ĐỂ PHÓNG TO HÌNH ẢNH ĐÁNH GIÁ */}
            {previewImage && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 animate-fade-in backdrop-blur-xs"
                    onClick={() => setPreviewImage(null)}
                >
                    <button
                        className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full text-white transition-colors"
                        onClick={() => setPreviewImage(null)}
                    >
                        <X size={24} />
                    </button>
                    <div
                        className="relative max-w-3xl max-h-[85vh] rounded-md overflow-hidden"
                        onClick={(e) => e.stopPropagation()} // Chặn đóng modal khi click trúng ảnh
                    >
                        <img
                            src={previewImage}
                            alt="Phóng to đánh giá"
                            className="w-full h-full object-contain max-h-[85vh] shadow-2xl border border-white/10"
                        />
                    </div>
                </div>
            )}

            {/* CSS ĐẢM BẢO ẨN SCROLLBAR MƯỢT MÀ */}
            <style>{`
                .no-scrollbar::-webkit-scrollbar { display: none; }
                .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
            `}</style>
        </div>
    );
}
