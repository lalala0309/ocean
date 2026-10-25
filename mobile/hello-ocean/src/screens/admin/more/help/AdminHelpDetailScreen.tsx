import type { RouteProp } from "@react-navigation/native";
import {
    useNavigation,
    useRoute,
} from "@react-navigation/native";

import type { NativeStackNavigationProp } from "@react-navigation/native-stack";

import {
    Text,
    View,
} from "react-native";

import AdminLayout from "../../../../layouts/AdminLayout";

import AdminScreenContainer from "../../../../components/admin/AdminScreenContainer";
import AdminSection from "../../../../components/admin/AdminSection";
import AdminPageHeader from "../../../../components/admin/common/AdminPageHeader";

import AdminHelpStepItem from "../../../../components/admin/more/help/AdminHelpStepItem";

import type {
    AdminStackParamList,
} from "../../../../navigation/types";

type NavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type HelpRoute =
    RouteProp<
        AdminStackParamList,
        "AdminHelpDetail"
    >;

type HelpStep = {
    title: string;
    description: string;
};

type HelpTopic = {
    title: string;

    description: string;

    steps: HelpStep[];

    note?: string;
};

const HELP_CONTENT: Record<
    string,
    HelpTopic
> = {
    dashboard: {
        title:
            "Dashboard và nghiệp vụ",

        description:
            "Cách sử dụng các chức năng quản trị nghiệp vụ chính.",

        steps: [
            {
                title:
                    "Theo dõi Dashboard",

                description:
                    "Kiểm tra số liệu tổng quan và sử dụng Truy cập nhanh để mở các module thường dùng.",
            },

            {
                title:
                    "Quản lý User và Provider",

                description:
                    "Mở danh sách tương ứng, tìm đối tượng và chọn bản ghi để xem chi tiết.",
            },

            {
                title:
                    "Theo dõi Booking",

                description:
                    "Kiểm tra trạng thái Booking, Provider được phân công và thông tin thanh toán liên quan.",
            },

            {
                title:
                    "Kiểm tra Payment và Refund",

                description:
                    "Sử dụng các màn Payment, Webhook và Refund Detail để điều tra giao dịch.",
            },
        ],

        note:
            "Không chỉnh sửa dữ liệu trực tiếp nếu chưa xác định rõ trạng thái nghiệp vụ liên quan.",
    },

    monitoring: {
        title:
            "Giám sát hệ thống",

        description:
            "Theo dõi tình trạng các thành phần kỹ thuật của Ocean.",

        steps: [
            {
                title:
                    "Kiểm tra Service Health",

                description:
                    "Xác định service đang UP, degraded hoặc gặp lỗi.",
            },

            {
                title:
                    "Kiểm tra API Traffic",

                description:
                    "Quan sát throughput, latency, error rate và anomaly.",
            },

            {
                title:
                    "Dùng Tracing",

                description:
                    "Theo traceId để xác định request đi qua các service nào.",
            },

            {
                title:
                    "Kiểm tra hạ tầng",

                description:
                    "Dùng Database, Redis và Network Monitoring khi nghi ngờ vấn đề ở tầng hạ tầng.",
            },
        ],
    },

    security: {
        title:
            "Bảo mật và cảnh báo",

        description:
            "Điều tra sự kiện bất thường và xử lý cảnh báo.",

        steps: [
            {
                title:
                    "Mở Security Center",

                description:
                    "Kiểm tra login failure, brute-force, IP bất thường và token replay.",
            },

            {
                title:
                    "Xem Security Event",

                description:
                    "Đọc timeline, user, IP, session và trace liên quan.",
            },

            {
                title:
                    "Xử lý Alert",

                description:
                    "Mở cảnh báo, kiểm tra nguyên nhân rồi chuyển sang module liên quan.",
            },

            {
                title:
                    "Ghi nhận thao tác",

                description:
                    "Các thao tác quản trị nhạy cảm cần được lưu trong Audit Log.",
            },
        ],
    },

    moderation: {
        title:
            "Chat và kiểm duyệt",

        description:
            "Quản lý nội dung và báo cáo trong Ocean.",

        steps: [
            {
                title:
                    "Kiểm tra Report",

                description:
                    "Đọc nội dung bị báo cáo và bằng chứng liên quan.",
            },

            {
                title:
                    "Xem lịch sử phòng Chat",

                description:
                    "Xác minh ngữ cảnh trước khi đưa ra quyết định.",
            },

            {
                title:
                    "Áp dụng Restriction",

                description:
                    "Chỉ hạn chế chat khi đã có căn cứ và ghi rõ lý do.",
            },
        ],
    },

    operation: {
        title:
            "Điều hành hệ thống",

        description:
            "Các thao tác quản trị có ảnh hưởng toàn hệ thống.",

        steps: [
            {
                title:
                    "Gửi thông báo",

                description:
                    "Tạo, lưu nháp, lên lịch hoặc gửi thông báo hệ thống.",
            },

            {
                title:
                    "Bảo trì",

                description:
                    "Chọn phạm vi và thời gian trước khi kích hoạt maintenance.",
            },

            {
                title:
                    "Cấu hình nghiệp vụ",

                description:
                    "Điều chỉnh Booking, Payment, Refund, phí và luật uy tín.",
            },

            {
                title:
                    "Kiểm tra Audit Log",

                description:
                    "Xác nhận ai đã thực hiện thay đổi và giá trị trước/sau.",
            },
        ],

        note:
            "Nên kiểm tra ảnh hưởng trước khi thay đổi cấu hình dùng chung.",
    },
};

export default function AdminHelpDetailScreen() {
    const navigation =
        useNavigation<NavigationProp>();

    const route =
        useRoute<HelpRoute>();

    const {
        topicId,
    } = route.params;

    const topic =
        HELP_CONTENT[
        topicId
        ];

    if (!topic) {
        return (
            <AdminLayout>
                <AdminPageHeader
                    title="Hướng dẫn"
                    onBack={() => {
                        navigation.goBack();
                    }}
                />

                <AdminScreenContainer>
                    <Text className="text-sm text-text">
                        Không tìm thấy nội dung hướng dẫn.
                    </Text>
                </AdminScreenContainer>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <AdminPageHeader
                title={topic.title}
                subtitle="Hướng dẫn Ocean Admin"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-5 rounded-2xl border border-border bg-white p-4">
                    <Text className="text-[11px] leading-5 text-text-secondary">
                        {topic.description}
                    </Text>
                </View>

                <AdminSection
                    title="Các bước"
                >
                    <View className="rounded-2xl border border-border bg-white px-4 py-2">
                        {topic.steps.map(
                            (
                                step,
                                index,
                            ) => (
                                <AdminHelpStepItem
                                    key={`${topicId}-${index}`}
                                    index={
                                        index + 1
                                    }
                                    title={
                                        step.title
                                    }
                                    description={
                                        step.description
                                    }
                                />
                            ),
                        )}
                    </View>
                </AdminSection>

                {topic.note ? (
                    <AdminSection
                        title="Lưu ý"
                    >
                        <View className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                            <Text className="text-[10px] leading-5 text-amber-800">
                                {topic.note}
                            </Text>
                        </View>
                    </AdminSection>
                ) : null}
            </AdminScreenContainer>
        </AdminLayout>
    );
}
