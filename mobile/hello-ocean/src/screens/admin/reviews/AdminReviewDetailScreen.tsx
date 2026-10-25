import type { RouteProp } from "@react-navigation/native";
import type {
    LucideIcon,
} from "lucide-react-native";

import {
    AlertTriangle,
    CalendarCheck2,
    CheckCircle2,
    ChevronRight,
    Clock3,
    EyeOff,
    Flag,
    ImageIcon,
    MessageSquareReply,
    RotateCcw,
    ShieldAlert,
    Star,
    Store,
    ThumbsUp,
    Trash2,
    UserRound,
    Wrench,
} from "lucide-react-native";

import {
    Image,
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../components/admin/AdminSection";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type AdminReviewDetailRouteProp =
    RouteProp<
        AdminStackParamList,
        "AdminReviewDetail"
    >;

type ReviewStatus =
    | "VISIBLE"
    | "REPORTED"
    | "REVIEWING"
    | "HIDDEN";

type ReviewReply = {
    content: string;

    repliedAt: string;

    repliedBy: string;
};

type MockReviewDetail = {
    reviewId: string;

    rating: number;

    status: ReviewStatus;

    content: string;

    createdAt: string;

    helpfulCount: number;

    images: string[];

    reply?: ReviewReply;

    reviewerId: number;

    reviewerName: string;

    providerId: number;

    providerName: string;

    bookingId: number;

    bookingCode: string;

    serviceId: number;

    serviceName: string;

    reportId?: string;

    violationReason?: string;

    moderationSource?: string;
};

/* =========================
   MOCK DATA
========================= */

const MOCK_REVIEW_DETAILS: Record<
    string,
    MockReviewDetail
> = {
    "RV-0248": {
        reviewId: "RV-0248",

        rating: 1,

        status: "REPORTED",

        content:
            "Nhà cung cấp yêu cầu tôi liên hệ riêng và thanh toán ngoài Ocean.",

        createdAt:
            "08/08/2026 · 20:42",

        helpfulCount: 14,

        images: [
            "https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=900",
            "https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?w=900",
        ],

        reply: {
            repliedBy:
                "Minh Anh Home Care",

            repliedAt:
                "08/08/2026 · 21:10",

            content:
                "Chúng tôi đã tiếp nhận phản hồi và sẽ kiểm tra lại nhân viên phụ trách Booking này.",
        },

        reviewerId: 7,

        reviewerName:
            "Nguyễn Minh Thư",

        providerId: 201,

        providerName:
            "Minh Anh Home Care",

        bookingId: 501,

        bookingCode:
            "BK-20260806-0501",

        serviceId: 101,

        serviceName:
            "Vệ sinh nhà ở",

        reportId:
            "RP-0082",

        violationReason:
            "Nội dung có dấu hiệu liên quan đến giao dịch ngoài nền tảng.",

        moderationSource:
            "Người dùng báo cáo",
    },

    "RV-0247": {
        reviewId: "RV-0247",

        rating: 5,

        status: "VISIBLE",

        content:
            "Dịch vụ rất tốt, nhân viên đến đúng giờ và xử lý nhanh.",

        createdAt:
            "08/08/2026 · 19:16",

        helpfulCount: 8,

        images: [
            "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=900",
        ],

        reply: {
            repliedBy:
                "HomeFix",

            repliedAt:
                "08/08/2026 · 19:45",

            content:
                "Cảm ơn bạn đã sử dụng dịch vụ và dành thời gian đánh giá cho HomeFix.",
        },

        reviewerId: 12,

        reviewerName:
            "Trần Quốc Huy",

        providerId: 205,

        providerName:
            "HomeFix",

        bookingId: 504,

        bookingCode:
            "BK-20260806-0504",

        serviceId: 106,

        serviceName:
            "Sửa chữa điện nước",
    },
};

const DEFAULT_REVIEW =
    MOCK_REVIEW_DETAILS[
    "RV-0248"
    ];

/* =========================
   SCREEN
========================= */

export default function AdminReviewDetailScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const route =
        useRoute<AdminReviewDetailRouteProp>();

    const reviewId =
        route.params
            ?.reviewId ??
        "RV-0248";

    const review =
        MOCK_REVIEW_DETAILS[
        reviewId
        ] ??
        DEFAULT_REVIEW;

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Chi tiết đánh giá"
                subtitle={
                    review.reviewId
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                {/* Summary */}
                <View className="mb-6 rounded-2xl border border-border bg-white p-4">
                    <View className="flex-row items-start gap-3">
                        <View className="h-12 w-12 items-center justify-center rounded-2xl bg-sky">
                            <Star
                                size={23}
                                color="#D97706"
                                fill="#D97706"
                                strokeWidth={2}
                            />
                        </View>

                        <View className="flex-1">
                            <View className="flex-row items-start justify-between gap-3">
                                <View className="flex-1">
                                    <Text className="text-lg font-black text-text">
                                        {
                                            review.reviewId
                                        }
                                    </Text>

                                    <View className="mt-1 flex-row items-center gap-1">
                                        <Star
                                            size={14}
                                            color="#D97706"
                                            fill="#D97706"
                                        />

                                        <Text className="text-sm font-black text-amber-700">
                                            {
                                                review.rating
                                            }
                                            /5
                                        </Text>
                                    </View>
                                </View>

                                <ReviewStatusBadge
                                    status={
                                        review.status
                                    }
                                />
                            </View>

                            <View className="mt-4 flex-row items-center gap-2">
                                <UserRound
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        review.reviewerName
                                    }
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <Clock3
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        review.createdAt
                                    }
                                </Text>
                            </View>

                            <View className="mt-2 flex-row items-center gap-2">
                                <ThumbsUp
                                    size={15}
                                    color="#64748B"
                                />

                                <Text className="text-xs text-text-secondary">
                                    {
                                        review.helpfulCount
                                    }{" "}
                                    người thấy
                                    đánh giá
                                    này hữu ích
                                </Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Rating */}
                <AdminSection
                    title="Điểm đánh giá"
                    description="Mức độ hài lòng của khách hàng"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <View className="flex-row items-center gap-2">
                            {[
                                1,
                                2,
                                3,
                                4,
                                5,
                            ].map(
                                (
                                    star,
                                ) => (
                                    <Star
                                        key={
                                            star
                                        }
                                        size={
                                            28
                                        }
                                        color={
                                            star <=
                                                review.rating
                                                ? "#D97706"
                                                : "#CBD5E1"
                                        }
                                        fill={
                                            star <=
                                                review.rating
                                                ? "#D97706"
                                                : "transparent"
                                        }
                                    />
                                ),
                            )}
                        </View>

                        <View className="mt-3 flex-row items-center justify-between">
                            <Text className="text-sm font-black text-text">
                                {
                                    review.rating
                                }{" "}
                                / 5 sao
                            </Text>

                            <View className="flex-row items-center gap-1.5">
                                <ThumbsUp
                                    size={15}
                                    color="#2F416D"
                                />

                                <Text className="text-xs font-bold text-primary">
                                    {
                                        review.helpfulCount
                                    }{" "}
                                    hữu ích
                                </Text>
                            </View>
                        </View>
                    </View>
                </AdminSection>

                {/* Content */}
                <AdminSection
                    title="Nội dung đánh giá"
                    description="Nội dung do khách hàng gửi"
                >
                    <View className="rounded-2xl border border-border bg-white p-4">
                        <Text className="text-sm leading-6 text-text">
                            {
                                review.content
                            }
                        </Text>
                    </View>
                </AdminSection>

                {/* Images */}
                {review.images.length >
                    0 && (
                        <AdminSection
                            title="Hình ảnh đánh giá"
                            description={`${review.images.length} hình ảnh được khách hàng đính kèm`}
                        >
                            <ScrollView
                                horizontal
                                showsHorizontalScrollIndicator={
                                    false
                                }
                                contentContainerStyle={{
                                    gap: 10,
                                }}
                            >
                                {review.images.map(
                                    (
                                        image,
                                        index,
                                    ) => (
                                        <Pressable
                                            key={`${image}-${index}`}
                                            onPress={() => {
                                                console.log(
                                                    "Mở ảnh:",
                                                    index,
                                                );
                                            }}
                                            className="overflow-hidden rounded-2xl border border-border bg-white"
                                        >
                                            <Image
                                                source={{
                                                    uri: image,
                                                }}
                                                className="h-40 w-56"
                                                resizeMode="cover"
                                            />

                                            <View className="flex-row items-center gap-2 px-3 py-2.5">
                                                <ImageIcon
                                                    size={
                                                        14
                                                    }
                                                    color="#64748B"
                                                />

                                                <Text className="text-[11px] font-semibold text-text-secondary">
                                                    Hình{" "}
                                                    {
                                                        index +
                                                        1
                                                    }
                                                </Text>
                                            </View>
                                        </Pressable>
                                    ),
                                )}
                            </ScrollView>
                        </AdminSection>
                    )}

                {/* Provider reply */}
                {review.reply && (
                    <AdminSection
                        title="Phản hồi của nhà cung cấp"
                        description="Phản hồi trực tiếp đối với đánh giá"
                    >
                        <View className="rounded-2xl border border-border bg-white p-4">
                            <View className="flex-row items-start gap-3">
                                <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                                    <MessageSquareReply
                                        size={
                                            19
                                        }
                                        color="#2F416D"
                                    />
                                </View>

                                <View className="flex-1">
                                    <View className="flex-row items-start justify-between gap-3">
                                        <Text
                                            numberOfLines={
                                                1
                                            }
                                            className="flex-1 text-sm font-black text-text"
                                        >
                                            {
                                                review.reply.repliedBy
                                            }
                                        </Text>

                                        <Text className="text-[10px] text-text-secondary">
                                            {
                                                review.reply.repliedAt
                                            }
                                        </Text>
                                    </View>

                                    <View className="mt-1 self-start rounded-md bg-sky px-2 py-0.5">
                                        <Text className="text-[9px] font-black text-primary">
                                            NHÀ CUNG CẤP
                                        </Text>
                                    </View>

                                    <Text className="mt-3 text-sm leading-6 text-text">
                                        {
                                            review.reply.content
                                        }
                                    </Text>
                                </View>
                            </View>
                        </View>
                    </AdminSection>
                )}

                {/* Related */}
                <AdminSection
                    title="Thông tin liên quan"
                    description="Nhấn để xem chi tiết tương ứng"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <RelatedEntityItem
                            icon={
                                UserRound
                            }
                            label="Người đánh giá"
                            value={
                                review.reviewerName
                            }
                            tag="NGƯỜI DÙNG"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminUserDetail",
                                    {
                                        userId:
                                            review.reviewerId,
                                    },
                                );
                            }}
                        />

                        <RelatedEntityItem
                            icon={
                                Store
                            }
                            label="Nhà cung cấp"
                            value={
                                review.providerName
                            }
                            tag="NHÀ CUNG CẤP"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderDetail",
                                    {
                                        providerId:
                                            review.providerId,
                                    },
                                );
                            }}
                        />

                        <RelatedEntityItem
                            icon={
                                CalendarCheck2
                            }
                            label="Booking"
                            value={
                                review.bookingCode
                            }
                            tag="BOOKING"
                            onPress={() => {
                                navigation.navigate(
                                    "AdminBookingDetail",
                                    {
                                        bookingId:
                                            review.bookingId,
                                    },
                                );
                            }}
                        />

                        {/* SERVICE */}
                        <RelatedEntityItem
                            icon={Wrench}
                            label="Dịch vụ"
                            value={
                                review.serviceName
                            }
                            tag="DỊCH VỤ"
                            showDivider={
                                !!review.reportId
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminProviderServiceDetail",
                                    {
                                        providerId:
                                            review.providerId,

                                        serviceId:
                                            review.serviceId,
                                    },
                                );
                            }}
                        />

                        {review.reportId && (
                            <RelatedEntityItem
                                icon={
                                    Flag
                                }
                                label="Báo cáo liên quan"
                                value={
                                    review.reportId
                                }
                                tag="BÁO CÁO"
                                showDivider={
                                    false
                                }
                                onPress={() => {
                                    navigation.navigate(
                                        "AdminChatReportDetail",
                                        {
                                            reportId:
                                                review.reportId!,
                                        },
                                    );
                                }}
                            />
                        )}
                    </View>
                </AdminSection>

                {/* Moderation */}
                {(review.status ===
                    "REPORTED" ||
                    review.status ===
                    "REVIEWING" ||
                    review.status ===
                    "HIDDEN") && (
                        <AdminSection
                            title="Kiểm duyệt"
                            description="Thông tin kiểm tra nội dung đánh giá"
                        >
                            <View className="overflow-hidden rounded-2xl border border-border bg-white">
                                <InfoRow
                                    label="Trạng thái"
                                    value={getStatusLabel(
                                        review.status,
                                    )}
                                />

                                <InfoRow
                                    label="Nguồn"
                                    value={
                                        review.moderationSource ??
                                        "Hệ thống"
                                    }
                                />

                                <InfoRow
                                    label="Lý do"
                                    value={
                                        review.violationReason ??
                                        "Đang chờ xác minh"
                                    }
                                    showDivider={
                                        false
                                    }
                                />
                            </View>
                        </AdminSection>
                    )}

                {/* Warning */}
                {review.status ===
                    "REPORTED" && (
                        <View className="mb-6 flex-row items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                            <AlertTriangle
                                size={20}
                                color="#D97706"
                            />

                            <View className="flex-1">
                                <Text className="text-sm font-black text-amber-800">
                                    Đánh giá
                                    đang bị báo
                                    cáo
                                </Text>

                                <Text className="mt-1 text-xs leading-5 text-amber-700">
                                    Quản trị
                                    viên cần
                                    kiểm tra
                                    nội dung,
                                    hình ảnh,
                                    phản hồi và
                                    Booking liên
                                    quan trước
                                    khi đưa ra
                                    quyết định.
                                </Text>
                            </View>
                        </View>
                    )}

                {/* History */}
                <AdminSection
                    title="Lịch sử xử lý"
                    description="Các thay đổi liên quan đến đánh giá"
                >
                    <View className="overflow-hidden rounded-2xl border border-border bg-white">
                        <HistoryItem
                            icon={Star}
                            title="Đánh giá được tạo"
                            description="Khách hàng gửi đánh giá sau khi Booking hoàn thành."
                            time="20:42"
                        />

                        {review.reply && (
                            <HistoryItem
                                icon={
                                    MessageSquareReply
                                }
                                title="Nhà cung cấp phản hồi"
                                description="Nhà cung cấp đã gửi phản hồi đối với đánh giá."
                                time="21:10"
                            />
                        )}

                        {review.status !==
                            "VISIBLE" && (
                                <HistoryItem
                                    icon={Flag}
                                    title="Đánh giá được báo cáo"
                                    description="Nội dung được chuyển sang hàng chờ kiểm tra."
                                    time="21:15"
                                    showDivider={
                                        false
                                    }
                                />
                            )}
                    </View>
                </AdminSection>

                {/* Actions */}
                <AdminSection
                    title="Xử lý đánh giá"
                    description="Các thao tác quản trị đối với đánh giá"
                >
                    <View className="gap-3">
                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Không vi phạm",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <CheckCircle2
                                size={18}
                                color="#059669"
                            />

                            <Text className="text-sm font-bold text-success">
                                Không vi phạm
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Ẩn đánh giá",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <EyeOff
                                size={18}
                                color="#2F416D"
                            />

                            <Text className="text-sm font-bold text-primary">
                                Ẩn đánh giá
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Khôi phục đánh giá",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl border border-border bg-white px-4 py-3.5 active:bg-cream"
                        >
                            <RotateCcw
                                size={18}
                                color="#64748B"
                            />

                            <Text className="text-sm font-bold text-text">
                                Khôi phục
                            </Text>
                        </Pressable>

                        <Pressable
                            onPress={() => {
                                console.log(
                                    "Xóa mềm đánh giá",
                                );
                            }}
                            className="flex-row items-center justify-center gap-2 rounded-xl bg-danger px-4 py-3.5 active:opacity-90"
                        >
                            <Trash2
                                size={18}
                                color="#FFFFFF"
                            />

                            <Text className="text-sm font-black text-white">
                                Xóa mềm
                            </Text>
                        </Pressable>
                    </View>
                </AdminSection>

                {/* Notice */}
                <View className="mb-5 flex-row items-start gap-3 rounded-2xl border border-sky bg-sky/40 p-4">
                    <ShieldAlert
                        size={19}
                        color="#2F416D"
                    />

                    <Text className="flex-1 text-xs leading-5 text-text-secondary">
                        Việc ẩn hoặc xóa
                        đánh giá cần được
                        lưu lịch sử để đảm
                        bảo khả năng kiểm
                        tra và giải quyết
                        tranh chấp.
                    </Text>
                </View>
            </AdminScreenContainer>
        </AdminLayout>
    );
}

/* =========================
   STATUS
========================= */

function ReviewStatusBadge({
    status,
}: {
    status: ReviewStatus;
}) {
    if (status === "REPORTED") {
        return (
            <View className="rounded-lg bg-red-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-danger">
                    BÁO CÁO
                </Text>
            </View>
        );
    }

    if (status === "REVIEWING") {
        return (
            <View className="rounded-lg bg-amber-50 px-2.5 py-1">
                <Text className="text-[10px] font-black text-amber-700">
                    CẦN XEM
                </Text>
            </View>
        );
    }

    if (status === "HIDDEN") {
        return (
            <View className="rounded-lg bg-slate-100 px-2.5 py-1">
                <Text className="text-[10px] font-black text-slate-600">
                    ĐÃ ẨN
                </Text>
            </View>
        );
    }

    return (
        <View className="rounded-lg bg-emerald-50 px-2.5 py-1">
            <Text className="text-[10px] font-black text-success">
                HIỂN THỊ
            </Text>
        </View>
    );
}

function getStatusLabel(
    status: ReviewStatus,
) {
    switch (status) {
        case "VISIBLE":
            return "Đang hiển thị";

        case "REPORTED":
            return "Bị báo cáo";

        case "REVIEWING":
            return "Đang xem xét";

        case "HIDDEN":
            return "Đã ẩn";

        default:
            return status;
    }
}

/* =========================
   RELATED ENTITY
========================= */

function RelatedEntityItem({
    icon: Icon,
    label,
    value,
    tag,
    showDivider = true,
    onPress,
}: {
    icon: LucideIcon;

    label: string;

    value: string;

    tag: string;

    showDivider?: boolean;

    onPress?: () => void;
}) {
    return (
        <Pressable
            onPress={onPress}
            className={`flex-row items-center gap-3 px-4 py-4 active:bg-cream ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                    strokeWidth={2}
                />
            </View>

            <View className="flex-1">
                <View className="flex-row flex-wrap items-center gap-2">
                    <Text className="text-xs font-semibold text-text-secondary">
                        {label}
                    </Text>

                    <View className="rounded-md bg-sky px-2 py-0.5">
                        <Text className="text-[9px] font-black text-primary">
                            {tag}
                        </Text>
                    </View>
                </View>

                <Text
                    numberOfLines={1}
                    className="mt-1 text-sm font-bold text-text"
                >
                    {value}
                </Text>
            </View>

            <ChevronRight
                size={18}
                color="#64748B"
            />
        </Pressable>
    );
}

/* =========================
   INFO
========================= */

function InfoRow({
    label,
    value,
    showDivider = true,
}: {
    label: string;

    value: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-start justify-between gap-4 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <Text className="text-xs font-semibold text-text-secondary">
                {label}
            </Text>

            <Text className="max-w-[62%] text-right text-sm font-bold text-text">
                {value}
            </Text>
        </View>
    );
}

/* =========================
   HISTORY
========================= */

function HistoryItem({
    icon: Icon,
    title,
    description,
    time,
    showDivider = true,
}: {
    icon: LucideIcon;

    title: string;

    description: string;

    time: string;

    showDivider?: boolean;
}) {
    return (
        <View
            className={`flex-row items-start gap-3 px-4 py-4 ${showDivider
                ? "border-b border-border"
                : ""
                }`}
        >
            <View className="h-10 w-10 items-center justify-center rounded-xl bg-sky">
                <Icon
                    size={18}
                    color="#2F416D"
                />
            </View>

            <View className="flex-1">
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="flex-1 text-sm font-bold text-text">
                        {title}
                    </Text>

                    <Text className="text-[10px] text-text-secondary">
                        {time}
                    </Text>
                </View>

                <Text className="mt-1 text-xs leading-5 text-text-secondary">
                    {description}
                </Text>
            </View>
        </View>
    );
}
