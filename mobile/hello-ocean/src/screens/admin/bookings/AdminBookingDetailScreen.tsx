import type {
    NativeStackScreenProps,
} from "@react-navigation/native-stack";
import {
    ArrowLeft,
} from "lucide-react-native";
import {
    useMemo,
    useState,
} from "react";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import AdminSection from "../../../components/admin/AdminSection";
import AdminBookingAcceptance from "../../../components/admin/bookings/detail/AdminBookingAcceptance";
import AdminBookingDetailTabs, {
    type AdminBookingDetailTab,
} from "../../../components/admin/bookings/detail/AdminBookingDetailTabs";
import AdminBookingDisputeActions from "../../../components/admin/bookings/detail/AdminBookingDisputeActions";
import AdminBookingDisputeConversation from "../../../components/admin/bookings/detail/AdminBookingDisputeConversation";
import AdminBookingDisputeEvidence from "../../../components/admin/bookings/detail/AdminBookingDisputeEvidence";
import AdminBookingIncident from "../../../components/admin/bookings/detail/AdminBookingIncident";
import AdminBookingInformation from "../../../components/admin/bookings/detail/AdminBookingInformation";
import AdminBookingPayment from "../../../components/admin/bookings/detail/AdminBookingPayment";
import AdminBookingReview from "../../../components/admin/bookings/detail/AdminBookingReview";
import AdminBookingSummary from "../../../components/admin/bookings/detail/AdminBookingSummary";
import AdminBookingTimeline from "../../../components/admin/bookings/detail/AdminBookingTimeline";
import AdminLayout from "../../../layouts/AdminLayout";
import type {
    AdminStackParamList,
} from "../../../navigation/types";
import type {
    AdminBookingDetail,
} from "../../../types/admin/bookingDetail";

type Props =
    NativeStackScreenProps<
        AdminStackParamList,
        "AdminBookingDetail"
    >;

const mockBookingDetails: AdminBookingDetail[] = [
    {
        bookingId: 501,
        bookingCode:
            "BK-20260806-0501",
        status: "IN_PROGRESS",

        customerId: 7,
        customerName:
            "Nguyễn Minh Thư",
        customerPhone:
            "0912345678",
        customerAvatarUrl:
            "https://picsum.photos/seed/customer-501/500/500",

        providerId: 201,
        providerName:
            "Minh Anh Home Care",
        providerPhone:
            "0909123456",
        providerAvatarUrl:
            "https://picsum.photos/seed/provider-501/500/500",
        providerType:
            "ORGANIZATION",

        staffUserId: 36,
        staffName:
            "Trần Quốc Bảo",
        staffPhone:
            "0938123456",
        staffAvatarUrl:
            "https://picsum.photos/seed/staff-501/500/500",

        serviceId: 1001,
        serviceName:
            "Vệ sinh nhà theo giờ",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-detail-501/700/700",

        packageId: 1,
        packageName:
            "Gói 2 giờ",
        packageDescription:
            "Vệ sinh căn hộ nhỏ và khu vực sinh hoạt cơ bản.",

        durationMinutes: 120,
        scheduledTime:
            "2026-08-06T09:00:00",

        address:
            "123 Nguyễn Văn Cừ, phường An Khánh, Cần Thơ",
        ward: "An Khánh",
        province: "Cần Thơ",

        note:
            "Vui lòng gọi trước khi đến khoảng 10 phút.",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        originalAmount: 180000,
        discountAmount: 30000,
        finalServiceAmount: 150000,

        travelFee: 20000,
        surchargeAmount: 10000,

        totalAmount: 180000,

        paymentCode:
            "OCEAN-BK0501",
        bankTransactionId:
            "SEPAY-20260806-984512",
        paidAt:
            "2026-08-06T08:35:00",

        createdAt:
            "2026-08-06T08:30:00",
        updatedAt:
            "2026-08-06T09:40:00",

        timeline: [
            {
                timelineId: 1,
                title:
                    "Booking được tạo",
                description:
                    "Khách hàng đã hoàn tất yêu cầu đặt dịch vụ.",
                timestamp:
                    "2026-08-06T08:30:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 2,
                title:
                    "Đã thanh toán",
                description:
                    "Thanh toán Online được xác nhận thành công.",
                timestamp:
                    "2026-08-06T08:35:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 3,
                title:
                    "Nhà cung cấp đã nhận",
                description:
                    "Minh Anh Home Care đã chấp nhận Booking.",
                timestamp:
                    "2026-08-06T08:42:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 4,
                title:
                    "Nhân viên đang di chuyển",
                description:
                    "Nhân viên Trần Quốc Bảo đang đến địa chỉ khách hàng.",
                timestamp:
                    "2026-08-06T09:00:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 5,
                title:
                    "Đã đến địa điểm",
                description:
                    "Hệ thống xác nhận nhân viên đến đúng khu vực.",
                timestamp:
                    "2026-08-06T09:25:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 6,
                title:
                    "Đang thực hiện",
                description:
                    "Dịch vụ hiện đang được thực hiện.",
                timestamp:
                    "2026-08-06T09:40:00",
                status:
                    "CURRENT",
            },
            {
                timelineId: 7,
                title:
                    "Hoàn thành",
                description:
                    "Chờ xác nhận hoàn thành dịch vụ.",
                timestamp: null,
                status:
                    "PENDING",
            },
        ],

        incidents: [
            {
                incidentId: 1,
                type:
                    "LATE_ARRIVAL",
                title:
                    "Đến trễ 8 phút",
                description:
                    "Nhân viên đến sau thời gian dự kiến 8 phút do kẹt xe.",
                createdAt:
                    "2026-08-06T09:28:00",
                resolved: true,
            },
            {
                incidentId: 2,
                type:
                    "LOCATION_EVIDENCE",
                title:
                    "Xác nhận vị trí đến",
                description:
                    "GPS của nhân viên nằm trong bán kính cho phép khi xác nhận.",
                createdAt:
                    "2026-08-06T09:25:00",
                resolved: true,
            },
        ],

        acceptance: null,
    },
    {
        bookingId: 503,
        bookingCode:
            "BK-20260805-0503",
        status: "COMPLETED",

        customerId: 19,
        customerName:
            "Lê Thu Trang",
        customerPhone:
            "0903456789",
        customerAvatarUrl:
            "https://picsum.photos/seed/customer-503/500/500",

        providerId: 201,
        providerName:
            "Minh Anh Home Care",
        providerPhone:
            "0909123456",
        providerAvatarUrl:
            "https://picsum.photos/seed/provider-503/500/500",
        providerType:
            "ORGANIZATION",

        staffUserId: 38,
        staffName:
            "Nguyễn Thanh Sơn",
        staffPhone:
            "0934567890",
        staffAvatarUrl:
            "https://picsum.photos/seed/staff-503/500/500",

        serviceId: 1004,
        serviceName:
            "Giặt sofa tại nhà",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-detail-503/700/700",

        packageId: 4,
        packageName:
            "Gói sofa 3 chỗ",
        packageDescription:
            "Giặt sạch sofa, xử lý bụi bẩn và khử mùi.",

        durationMinutes: 150,
        scheduledTime:
            "2026-08-05T14:00:00",

        address:
            "Khu dân cư Hưng Phú, phường Hưng Phú, Cần Thơ",
        ward: "Hưng Phú",
        province: "Cần Thơ",

        note:
            "Nhà có trẻ nhỏ, vui lòng sử dụng dung dịch an toàn.",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        originalAmount: 350000,
        discountAmount: 50000,
        finalServiceAmount: 300000,

        travelFee: 20000,
        surchargeAmount: 0,

        totalAmount: 320000,

        paymentCode:
            "OCEAN-BK0503",
        bankTransactionId:
            "SEPAY-20260805-503861",
        paidAt:
            "2026-08-05T13:15:00",

        createdAt:
            "2026-08-05T13:10:00",
        updatedAt:
            "2026-08-05T17:20:00",

        timeline: [
            {
                timelineId: 1,
                title:
                    "Booking được tạo",
                description:
                    "Khách hàng đã hoàn tất yêu cầu đặt dịch vụ.",
                timestamp:
                    "2026-08-05T13:10:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 2,
                title:
                    "Đã thanh toán",
                description:
                    "Thanh toán Online được xác nhận.",
                timestamp:
                    "2026-08-05T13:15:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 3,
                title:
                    "Nhà cung cấp đã nhận",
                description:
                    "Minh Anh Home Care đã chấp nhận Booking.",
                timestamp:
                    "2026-08-05T13:20:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 4,
                title:
                    "Nhân viên đang di chuyển",
                description:
                    "Nhân viên đang đến địa chỉ thực hiện.",
                timestamp:
                    "2026-08-05T13:45:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 5,
                title:
                    "Đã đến địa điểm",
                description:
                    "Hệ thống xác nhận nhân viên đã đến.",
                timestamp:
                    "2026-08-05T14:00:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 6,
                title:
                    "Đang thực hiện",
                description:
                    "Nhân viên bắt đầu thực hiện dịch vụ.",
                timestamp:
                    "2026-08-05T14:05:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 7,
                title:
                    "Hoàn thành",
                description:
                    "Dịch vụ đã hoàn thành và được khách hàng nghiệm thu.",
                timestamp:
                    "2026-08-05T16:30:00",
                status:
                    "COMPLETED",
            },
        ],

        incidents: [],

        acceptance: {
            acceptanceId: 1,

            completedAt:
                "2026-08-05T16:20:00",

            confirmedAt:
                "2026-08-05T16:30:00",

            confirmedByName:
                "Lê Thu Trang",

            confirmedByRole:
                "CUSTOMER",

            completionNote:
                "Sofa đã được làm sạch, khử mùi và bàn giao đầy đủ.",

            images: [
                {
                    imageId: 1,
                    type: "BEFORE",
                    imageUrl:
                        "https://picsum.photos/seed/acceptance-before-1/700/700",
                },
                {
                    imageId: 2,
                    type: "BEFORE",
                    imageUrl:
                        "https://picsum.photos/seed/acceptance-before-2/700/700",
                },
                {
                    imageId: 3,
                    type: "AFTER",
                    imageUrl:
                        "https://picsum.photos/seed/acceptance-after-1/700/700",
                },
                {
                    imageId: 4,
                    type: "AFTER",
                    imageUrl:
                        "https://picsum.photos/seed/acceptance-after-2/700/700",
                },
            ],

            review: {
                reviewId: 1,

                customerName:
                    "Lê Thu Trang",

                rating: 5,

                comment:
                    "Sofa sạch hơn mong đợi, nhân viên làm việc kỹ và rất lịch sự.",

                createdAt:
                    "2026-08-05T17:00:00",

                imageUrls: [
                    "https://picsum.photos/seed/booking-review-503/500/500",
                ],

                helpfulCount: 7,
                helpfulByCurrentUser:
                    false,

                providerReply:
                    "Cảm ơn bạn đã tin tưởng Minh Anh Home Care.",

                providerReplyAt:
                    "2026-08-05T17:20:00",
            },
        },
    },
    {
        bookingId: 504,
        bookingCode:
            "BK-20260805-0504",
        status: "BOOM",

        customerId: 25,
        customerName:
            "Phạm Quốc Huy",
        customerPhone:
            "0909000111",
        customerAvatarUrl: null,

        providerId: 202,
        providerName:
            "Nguyễn Văn Minh",
        providerPhone:
            "0918222333",
        providerAvatarUrl:
            "https://picsum.photos/seed/provider-individual-504/500/500",
        providerType:
            "INDIVIDUAL",

        staffUserId: null,
        staffName: null,
        staffPhone: null,
        staffAvatarUrl: null,

        serviceId: 1006,
        serviceName:
            "Sửa máy lạnh không lạnh",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-detail-504/700/700",

        packageId: 6,
        packageName:
            "Gói kiểm tra và sửa chữa",
        packageDescription:
            "Kiểm tra nguyên nhân và sửa lỗi cơ bản.",

        durationMinutes: 90,
        scheduledTime:
            "2026-08-05T09:00:00",

        address:
            "Phường Bình Thủy, Cần Thơ",
        ward: "Bình Thủy",
        province: "Cần Thơ",

        note: null,

        paymentMethod: "COD",
        paymentStatus: "UNPAID",

        originalAmount: 350000,
        discountAmount: 0,
        finalServiceAmount: 350000,

        travelFee: 30000,
        surchargeAmount: 50000,

        totalAmount: 430000,

        paymentCode: null,
        bankTransactionId: null,
        paidAt: null,

        createdAt:
            "2026-08-05T07:45:00",
        updatedAt:
            "2026-08-05T09:20:00",

        timeline: [
            {
                timelineId: 1,
                title:
                    "Booking được tạo",
                description:
                    "Khách hàng chọn thanh toán COD.",
                timestamp:
                    "2026-08-05T07:45:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 2,
                title:
                    "Nhà cung cấp đã nhận",
                description:
                    "Nhà cung cấp cá nhân đã chấp nhận Booking.",
                timestamp:
                    "2026-08-05T07:50:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 3,
                title:
                    "Nhà cung cấp đã đến",
                description:
                    "Nhà cung cấp xác nhận đã đến địa điểm.",
                timestamp:
                    "2026-08-05T09:00:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 4,
                title:
                    "Khách hàng không xuất hiện",
                description:
                    "Không liên hệ được với khách hàng sau nhiều lần gọi.",
                timestamp:
                    "2026-08-05T09:20:00",
                status:
                    "FAILED",
            },
        ],

        incidents: [
            {
                incidentId: 10,
                type: "BOOM",
                title:
                    "Khách hàng BOOM",
                description:
                    "Nhà cung cấp đã đến nhưng khách hàng không xuất hiện và không phản hồi.",
                createdAt:
                    "2026-08-05T09:20:00",
                resolved: false,
            },
            {
                incidentId: 11,
                type:
                    "CALL_EVIDENCE",
                title:
                    "Bằng chứng cuộc gọi",
                description:
                    "Có 3 cuộc gọi không được trả lời trong thời gian xử lý.",
                createdAt:
                    "2026-08-05T09:15:00",
                resolved: true,
            },
            {
                incidentId: 12,
                type:
                    "LOCATION_EVIDENCE",
                title:
                    "Bằng chứng vị trí",
                description:
                    "GPS xác nhận nhà cung cấp đã có mặt tại khu vực thực hiện.",
                createdAt:
                    "2026-08-05T09:00:00",
                resolved: true,
            },
        ],

        acceptance: null,
    },
    {
        bookingId: 505,
        bookingCode:
            "BK-20260804-0505",
        status: "DISPUTED",

        customerId: 31,
        customerName:
            "Đỗ Tuấn Kiệt",
        customerPhone:
            "0911444555",
        customerAvatarUrl:
            "https://picsum.photos/seed/customer-505/500/500",

        providerId: 204,
        providerName:
            "Điện lạnh Thành Công",
        providerPhone:
            "0908777666",
        providerAvatarUrl:
            "https://picsum.photos/seed/provider-505/500/500",
        providerType:
            "ORGANIZATION",

        staffUserId: 45,
        staffName:
            "Nguyễn Hoàng Phúc",
        staffPhone:
            "0933444555",
        staffAvatarUrl:
            "https://picsum.photos/seed/staff-505/500/500",

        serviceId: 1008,
        serviceName:
            "Sửa máy giặt không vắt",
        serviceImageUrl:
            "https://picsum.photos/seed/booking-detail-505/700/700",

        packageId: 8,
        packageName:
            "Gói kiểm tra và sửa chữa",
        packageDescription:
            "Kiểm tra nguyên nhân, sửa chữa và thay linh kiện cơ bản.",

        durationMinutes: 120,
        scheduledTime:
            "2026-08-04T15:00:00",

        address:
            "Phường Mỹ Bình, An Giang",
        ward: "Mỹ Bình",
        province: "An Giang",

        note:
            "Máy giặt không thực hiện được bước vắt.",

        paymentMethod: "ONLINE",
        paymentStatus: "PAID",

        originalAmount: 420000,
        discountAmount: 0,
        finalServiceAmount: 420000,

        travelFee: 20000,
        surchargeAmount: 0,

        totalAmount: 440000,

        paymentCode:
            "OCEAN-BK0505",
        bankTransactionId:
            "SEPAY-20260804-505221",
        paidAt:
            "2026-08-04T14:20:00",

        createdAt:
            "2026-08-04T14:15:00",
        updatedAt:
            "2026-08-05T08:30:00",

        timeline: [
            {
                timelineId: 1,
                title:
                    "Booking được tạo",
                description:
                    "Khách hàng đã tạo Booking và thanh toán Online.",
                timestamp:
                    "2026-08-04T14:15:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 2,
                title:
                    "Nhà cung cấp đã nhận",
                description:
                    "Điện lạnh Thành Công đã chấp nhận Booking.",
                timestamp:
                    "2026-08-04T14:30:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 3,
                title:
                    "Nhân viên đã đến",
                description:
                    "Hệ thống xác nhận nhân viên có mặt tại địa điểm.",
                timestamp:
                    "2026-08-04T15:02:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 4,
                title:
                    "Dịch vụ đã hoàn thành",
                description:
                    "Nhân viên xác nhận đã hoàn tất sửa chữa máy giặt.",
                timestamp:
                    "2026-08-04T17:10:00",
                status:
                    "COMPLETED",
            },
            {
                timelineId: 5,
                title:
                    "Khách hàng gửi khiếu nại",
                description:
                    "Khách hàng phản ánh máy giặt vẫn không thực hiện được bước vắt.",
                timestamp:
                    "2026-08-05T08:00:00",
                status:
                    "FAILED",
            },
            {
                timelineId: 6,
                title:
                    "Đang xác minh",
                description:
                    "Admin đang kiểm tra bằng chứng từ khách hàng và nhà cung cấp.",
                timestamp:
                    "2026-08-05T08:30:00",
                status:
                    "CURRENT",
            },
        ],

        incidents: [
            {
                incidentId: 20,
                incidentCode:
                    "DSP-20260805-0020",

                type: "COMPLAINT",
                status: "VERIFYING",

                title:
                    "Dịch vụ chưa khắc phục lỗi",
                description:
                    "Khách hàng phản ánh máy giặt vẫn không thực hiện được bước vắt sau khi nhân viên hoàn thành sửa chữa.",

                reporterId: 31,
                reporterName:
                    "Đỗ Tuấn Kiệt",
                reporterRole:
                    "CUSTOMER",

                customerResponse:
                    "Sau khi nhân viên rời đi, tôi thử giặt lại nhưng máy vẫn dừng ở bước vắt. Tôi đã gửi video ghi lại tình trạng máy.",

                providerResponse:
                    "Khi bàn giao, máy đã chạy thử bình thường. Nhà cung cấp đề nghị được kiểm tra lại máy tại nhà khách hàng.",

                adminConclusion: null,
                resolvedByName: null,
                resolvedAt: null,

                refundAmount: null,
                providerPayoutAmount: null,

                evidences: [
                    {
                        evidenceId: 201,
                        type: "VIDEO",
                        title:
                            "Video máy không vắt",
                        description:
                            "Video do khách hàng cung cấp sau khi dịch vụ hoàn thành.",
                        fileUrl:
                            "https://example.com/evidence/booking-505-washer-video.mp4",
                        thumbnailUrl:
                            "https://picsum.photos/seed/evidence-video-505/500/350",
                        createdAt:
                            "2026-08-05T08:02:00",
                    },
                    {
                        evidenceId: 202,
                        type: "IMAGE",
                        title:
                            "Ảnh màn hình báo lỗi",
                        description:
                            "Màn hình máy giặt hiển thị mã lỗi trong quá trình vắt.",
                        fileUrl:
                            "https://picsum.photos/seed/evidence-image-505/700/700",
                        thumbnailUrl:
                            "https://picsum.photos/seed/evidence-image-505/500/500",
                        createdAt:
                            "2026-08-05T08:03:00",
                    },
                    {
                        evidenceId: 203,
                        type: "CALL",
                        title:
                            "Lịch sử cuộc gọi",
                        description:
                            "Hai cuộc gọi giữa khách hàng và nhà cung cấp sau khi hoàn thành dịch vụ.",
                        createdAt:
                            "2026-08-05T08:10:00",
                    },
                    {
                        evidenceId: 204,
                        type: "LOCATION",
                        title:
                            "Vị trí thực hiện",
                        description:
                            "GPS xác nhận nhân viên có mặt tại địa điểm từ 15:02 đến 17:12.",
                        createdAt:
                            "2026-08-04T15:02:00",
                    },
                    {
                        evidenceId: 205,
                        type: "MESSAGE",
                        title:
                            "Tin nhắn sau dịch vụ",
                        description:
                            "Trao đổi giữa khách hàng và nhà cung cấp về tình trạng máy.",
                        createdAt:
                            "2026-08-05T08:15:00",
                    },
                ],

                createdAt:
                    "2026-08-05T08:00:00",

                resolved: false,
            },
        ],

        acceptance: null,
    },
];

export default function AdminBookingDetailScreen({
    navigation,
    route,
}: Props) {
    const bookingId =
        route.params?.bookingId;

    const booking =
        useMemo(() => {
            if (!bookingId) {
                return null;
            }

            return (
                mockBookingDetails.find(
                    (item) =>
                        item.bookingId ===
                        bookingId,
                ) ?? null
            );
        }, [bookingId]);

    const [
        activeTab,
        setActiveTab,
    ] =
        useState<AdminBookingDetailTab>(
            "OVERVIEW",
        );

    if (!booking) {
        return (
            <AdminLayout>
                <View className="flex-1 bg-background">
                    <BookingHeader
                        title="Chi tiết Booking"
                        onBack={() => {
                            navigation.goBack();
                        }}
                    />

                    <View className="flex-1 items-center justify-center px-5">
                        <Text className="text-lg font-black text-text">
                            Không tìm thấy Booking
                        </Text>

                        <Text className="mt-2 text-center text-sm leading-5 text-text-secondary">
                            Booking không tồn tại hoặc màn hình chưa nhận được bookingId.
                        </Text>

                        <Pressable
                            onPress={() => {
                                navigation.goBack();
                            }}
                            className="mt-5 rounded-xl bg-primary px-5 py-3"
                        >
                            <Text className="font-bold text-white">
                                Quay lại
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </AdminLayout>
        );
    }

    const unresolvedIncidentCount =
        booking.incidents.filter(
            (item) =>
                !item.resolved,
        ).length;

    const primaryIncident =
        booking.incidents.find(
            (incident) =>
                incident.type ===
                "COMPLAINT" ||
                incident.type ===
                "BOOM" ||
                incident.type ===
                "CANCELLATION",
        ) ??
        booking.incidents[0] ??
        null;

    return (
        <AdminLayout>
            <BookingHeader
                title="Chi tiết Booking"
                subtitle={
                    booking.bookingCode
                }
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <ScrollView
                className="flex-1 bg-background"
                contentContainerClassName="pb-10"
                showsVerticalScrollIndicator={
                    false
                }
            >
                <AdminBookingSummary
                    booking={booking}
                />

                <AdminBookingDetailTabs
                    activeTab={activeTab}
                    incidentCount={
                        unresolvedIncidentCount
                    }
                    hasAcceptance={
                        !!booking.acceptance
                    }
                    onChangeTab={
                        setActiveTab
                    }
                />

                <View className="px-3 pt-3">
                    {activeTab ===
                        "OVERVIEW" && (
                            <AdminSection
                                title="Tổng quan Booking"
                                description="Thông tin các bên và dịch vụ"
                            >
                                <AdminBookingInformation
                                    booking={booking}
                                    onPressCustomer={() => {
                                        navigation.navigate(
                                            "AdminUserDetail",
                                            {
                                                userId:
                                                    booking.customerId,
                                            },
                                        );
                                    }}
                                    onPressProvider={() => {
                                        navigation.navigate(
                                            "AdminProviderDetail",
                                            {
                                                providerId:
                                                    booking.providerId,
                                            },
                                        );
                                    }}
                                />
                            </AdminSection>
                        )}

                    {activeTab ===
                        "TIMELINE" && (
                            <AdminSection
                                title="Tiến trình Booking"
                                description="Lịch sử trạng thái theo thời gian"
                            >
                                <AdminBookingTimeline
                                    items={
                                        booking.timeline
                                    }
                                />
                            </AdminSection>
                        )}

                    {activeTab ===
                        "PAYMENT" && (
                            <AdminSection
                                title="Thanh toán"
                                description="Giao dịch, các khoản phí và tổng tiền"
                            >
                                <AdminBookingPayment
                                    booking={booking}
                                />
                            </AdminSection>
                        )}

                    {activeTab ===
                        "ACCEPTANCE" && (
                            <>
                                <AdminSection
                                    title="Nghiệm thu"
                                    description="Kết quả và hình ảnh hoàn thành"
                                >
                                    <AdminBookingAcceptance
                                        acceptance={
                                            booking.acceptance
                                        }
                                    />
                                </AdminSection>

                                <AdminSection
                                    title="Đánh giá khách hàng"
                                    description="Số sao, bình luận và phản hồi"
                                >
                                    <AdminBookingReview
                                        review={
                                            booking
                                                .acceptance
                                                ?.review
                                        }
                                    />
                                </AdminSection>
                            </>
                        )}

                    {activeTab ===
                        "INCIDENT" && (
                            <>
                                <AdminSection
                                    title="Sự cố"
                                    description={`${booking.incidents.length} hồ sơ liên quan`}
                                >
                                    <AdminBookingIncident
                                        incidents={
                                            booking.incidents
                                        }
                                        onPressIncident={(
                                            incident,
                                        ) => {
                                            console.log(
                                                "Mở hồ sơ sự cố:",
                                                incident.incidentId,
                                            );
                                        }}
                                    />
                                </AdminSection>

                                {primaryIncident && (
                                    <>
                                        <AdminSection
                                            title="Phản hồi các bên"
                                            description="Ý kiến của khách hàng và nhà cung cấp"
                                        >
                                            <AdminBookingDisputeConversation
                                                incident={
                                                    primaryIncident
                                                }
                                            />
                                        </AdminSection>

                                        <AdminSection
                                            title="Bằng chứng"
                                            description={`${primaryIncident
                                                .evidences
                                                ?.length ?? 0
                                                } tài liệu liên quan`}
                                        >
                                            <AdminBookingDisputeEvidence
                                                evidences={
                                                    primaryIncident.evidences
                                                }
                                                onPressEvidence={(
                                                    evidence,
                                                ) => {
                                                    console.log(
                                                        "Mở bằng chứng:",
                                                        evidence.evidenceId,
                                                    );
                                                }}
                                            />
                                        </AdminSection>

                                        <AdminSection
                                            title="Xử lý của Admin"
                                            description="Xác minh và đưa ra quyết định"
                                        >
                                            <AdminBookingDisputeActions
                                                incident={
                                                    primaryIncident
                                                }
                                                onStartVerification={() => {
                                                    console.log(
                                                        "Bắt đầu xác minh",
                                                    );
                                                }}
                                                onRequestEvidence={() => {
                                                    console.log(
                                                        "Yêu cầu bổ sung bằng chứng",
                                                    );
                                                }}
                                                onAcceptComplaint={() => {
                                                    console.log(
                                                        "Chấp nhận khiếu nại",
                                                    );
                                                }}
                                                onRejectComplaint={() => {
                                                    console.log(
                                                        "Từ chối khiếu nại",
                                                    );
                                                }}
                                                onCreateRefund={() => {
                                                    console.log(
                                                        "Tạo yêu cầu hoàn tiền",
                                                    );
                                                }}
                                            />
                                        </AdminSection>
                                    </>
                                )}
                            </>
                        )}
                </View>
            </ScrollView>
        </AdminLayout>
    );
}

type BookingHeaderProps = {
    title: string;
    subtitle?: string;

    onBack: () => void;
};

function BookingHeader({
    title,
    subtitle,
    onBack,
}: BookingHeaderProps) {
    return (
        <View className="bg-primary px-5 py-3">
            <View className="flex-row items-center gap-2">
                <Pressable
                    onPress={onBack}
                    hitSlop={8}
                    className="h-12 w-12 items-center justify-center rounded-2xl bg-white/15 active:bg-white/25"
                >
                    <ArrowLeft
                        size={23}
                        color="#FFFFFF"
                    />
                </Pressable>

                <View className="flex-1">
                    <Text
                        numberOfLines={1}
                        className="text-xl font-black text-white"
                    >
                        {title}
                    </Text>

                    {!!subtitle && (
                        <Text
                            numberOfLines={1}
                            className="mt-0.5 text-xs text-white/70"
                        >
                            {subtitle}
                        </Text>
                    )}
                </View>
            </View>
        </View>
    );
}
