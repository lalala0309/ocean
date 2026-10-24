
import { ArrowLeft, ChartColumn } from "lucide-react-native";
import {
    Pressable,
    ScrollView,
    Text,
    View,
} from "react-native";

import { useNavigation } from "@react-navigation/native";

import ProviderHeader from "../../../components/provider/ProviderHeader";
import ProviderLayout from "../../../layouts/ProviderLayout";

export default function ProviderRevenueScreen() {
    const navigation = useNavigation();

    return (
        <ProviderLayout>
            <ProviderHeader />

            <ScrollView
                className="flex-1 bg-[#F5EFEB]"
                contentContainerStyle={{
                    paddingBottom: 32,
                }}
                showsVerticalScrollIndicator={false}
            >
                {/* HEADER */}
                <View className="px-5 pb-5 pt-5">
                    <View className="flex-row items-center">
                        <Pressable
                            onPress={() => navigation.goBack()}
                            className="mr-3 h-10 w-10 items-center justify-center rounded-xl border border-[#D9E6F2] bg-white"
                        >
                            <ArrowLeft
                                size={20}
                                color="#2F416D"
                            />
                        </Pressable>

                        <View className="flex-1">
                            <Text className="text-[20px] font-bold text-[#2F416D]">
                                Thống kê doanh thu
                            </Text>

                            <Text className="mt-1 text-[11px] text-[#587C8D]">
                                Báo cáo giá trị các đơn đã hoàn thành
                            </Text>
                        </View>
                    </View>
                </View>

                {/* NỘI DUNG TẠM THỜI */}
                <View className="px-5">
                    <View className="items-center rounded-2xl border border-[#D9E6F2] bg-white px-5 py-12">
                        <View className="h-16 w-16 items-center justify-center rounded-2xl bg-[#EEF2F7]">
                            <ChartColumn
                                size={30}
                                color="#2F416D"
                            />
                        </View>

                        <Text className="mt-4 text-[16px] font-bold text-[#2F416D]">
                            Thống kê doanh thu
                        </Text>

                        <Text className="mt-2 text-center text-[12px] leading-5 text-[#587C8D]">
                            Khu vực hiển thị báo cáo, biểu đồ
                            và dữ liệu doanh thu của nhà cung cấp.
                        </Text>
                    </View>
                </View>
            </ScrollView>
        </ProviderLayout>
    );
}
