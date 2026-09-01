import {
    Search,
    SlidersHorizontal,
} from "lucide-react-native";

import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import {
    useState,
} from "react";

import {
    useNavigation,
} from "@react-navigation/native";

import type {
    NativeStackNavigationProp,
} from "@react-navigation/native-stack";

import AdminScreenContainer from "../../../components/admin/AdminScreenContainer";
import AdminPageHeader from "../../../components/admin/common/AdminPageHeader";

import AdminComplaintSummary from "../../../components/admin/complaints/AdminComplaintSummary";

import AdminComplaintListItem, {
    type AdminComplaintListItemData,
    type ComplaintStatus,
} from "../../../components/admin/complaints/AdminComplaintListItem";

import AdminLayout from "../../../layouts/AdminLayout";

import type {
    AdminStackParamList,
} from "../../../navigation/types";

type AdminNavigationProp =
    NativeStackNavigationProp<
        AdminStackParamList
    >;

type ComplaintFilter =
    | "ALL"
    | ComplaintStatus;

const FILTERS: {
    label: string;
    value: ComplaintFilter;
}[] = [
        {
            label: "Tất cả",
            value: "ALL",
        },
        {
            label: "Chờ xử lý",
            value: "NEW",
        },
        {
            label: "Đang xử lý",
            value: "UNDER_REVIEW",
        },
        {
            label: "Đã giải quyết",
            value: "RESOLVED",
        },
        {
            label: "Đã từ chối",
            value: "REJECTED",
        },
    ];

const MOCK_COMPLAINTS: AdminComplaintListItemData[] =
    [
        {
            id: 81,
            code: "KN81",

            title:
                "Nhà cung cấp không thực hiện đúng nội dung dịch vụ",

            customerName:
                "Nguyễn Minh Thư",

            providerName:
                "Minh Anh Home Care",

            status: "NEW",

            priority: "HIGH",

            createdAt:
                "08/08/2026 · 21:20",
        },

        {
            id: 80,
            code: "KN80",

            title:
                "Tranh chấp chất lượng dịch vụ sau khi hoàn thành",

            customerName:
                "Trần Quốc Huy",

            providerName:
                "HomeFix",

            status:
                "UNDER_REVIEW",

            priority:
                "URGENT",

            createdAt:
                "08/08/2026 · 19:40",
        },

        {
            id: 79,
            code: "KN79",

            title:
                "Khiếu nại hành vi của nhân viên thực hiện",

            customerName:
                "Phạm Hoàng An",

            providerName:
                "Ocean Cleaning",

            status:
                "RESOLVED",

            priority:
                "MEDIUM",

            createdAt:
                "07/08/2026 · 17:12",
        },

        {
            id: 78,
            code: "KN78",

            title:
                "Yêu cầu xem xét lại kết quả Booking",

            customerName:
                "Lê Thanh Hà",

            providerName:
                "Fast Repair",

            status:
                "REJECTED",

            priority:
                "LOW",

            createdAt:
                "07/08/2026 · 13:05",
        },
    ];

export default function AdminComplaintsScreen() {
    const navigation =
        useNavigation<AdminNavigationProp>();

    const [
        selectedFilter,
        setSelectedFilter,
    ] =
        useState<ComplaintFilter>(
            "ALL",
        );

    const filtered =
        selectedFilter === "ALL"
            ? MOCK_COMPLAINTS
            : MOCK_COMPLAINTS.filter(
                (item) =>
                    item.status ===
                    selectedFilter,
            );

    return (
        <AdminLayout>
            <AdminPageHeader
                title="Khiếu nại & tranh chấp"
                subtitle="Tiếp nhận, thẩm định và xử lý"
                onBack={() => {
                    navigation.goBack();
                }}
            />

            <AdminScreenContainer>
                <View className="mb-6">
                    <Text className="text-2xl font-black text-text">
                        Khiếu nại & tranh chấp
                    </Text>

                    <Text className="mt-2 text-sm leading-5 text-text-secondary">
                        Theo dõi hồ sơ,
                        bằng chứng, phản hồi
                        của các bên và kết
                        quả xử lý.
                    </Text>
                </View>

                <View className="mb-6">
                    <AdminComplaintSummary />
                </View>

                <View className="mb-4 flex-row gap-2">
                    <Pressable
                        onPress={() => {
                            console.log(
                                "Tìm khiếu nại",
                            );
                        }}
                        className="flex-1 flex-row items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 active:bg-cream"
                    >
                        <Search
                            size={19}
                            color="#64748B"
                        />

                        <Text
                            numberOfLines={1}
                            className="flex-1 text-sm text-text-secondary"
                        >
                            Tìm mã, Booking,
                            khách hàng...
                        </Text>
                    </Pressable>

                    <Pressable
                        onPress={() => {
                            console.log(
                                "Lọc nâng cao",
                            );
                        }}
                        className="h-12 w-12 items-center justify-center rounded-xl border border-border bg-white"
                    >
                        <SlidersHorizontal
                            size={20}
                            color="#2F416D"
                        />
                    </Pressable>
                </View>

                <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={
                        false
                    }
                    className="mb-5"
                    contentContainerStyle={{
                        gap: 8,
                    }}
                >
                    {FILTERS.map(
                        (filter) => {
                            const active =
                                filter.value ===
                                selectedFilter;

                            return (
                                <Pressable
                                    key={
                                        filter.value
                                    }
                                    onPress={() => {
                                        setSelectedFilter(
                                            filter.value,
                                        );
                                    }}
                                    className={`rounded-xl border px-4 py-2 ${active
                                        ? "border-primary bg-primary"
                                        : "border-border bg-white"
                                        }`}
                                >
                                    <Text
                                        className={`text-xs font-bold ${active
                                            ? "text-white"
                                            : "text-text-secondary"
                                            }`}
                                    >
                                        {
                                            filter.label
                                        }
                                    </Text>
                                </Pressable>
                            );
                        },
                    )}
                </ScrollView>

                <View className="mb-4 flex-row justify-between">
                    <Text className="text-sm font-black text-text">
                        {filtered.length} hồ sơ
                    </Text>

                    <Text className="text-xs text-text-secondary">
                        Mới nhất trước
                    </Text>
                </View>

                {filtered.map(
                    (complaint) => (
                        <AdminComplaintListItem
                            key={
                                complaint.id
                            }
                            complaint={
                                complaint
                            }
                            onPress={() => {
                                navigation.navigate(
                                    "AdminComplaintDetail",
                                    {
                                        complaintId:
                                            complaint.id,
                                    },
                                );
                            }}
                        />
                    ),
                )}
            </AdminScreenContainer>
        </AdminLayout>
    );
}
