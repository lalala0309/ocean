import React from 'react';

import {
    ScrollView,
    View,
    Text,
    Pressable,
} from 'react-native';

import {
    MapPin,
    Copy,
} from 'lucide-react-native';

import * as Clipboard from 'expo-clipboard';

import type {
    NativeStackScreenProps,
} from '@react-navigation/native-stack';

import type {
    UserStackParamList,
} from '../../navigation/types';

import UserLayout from '../../layouts/UserLayout';

import { useAuth } from '../../hooks/useAuth';
import { useBookingDetail } from '../../hooks/useBookingDetail';

import CustomerTrackingMap from '../../components/booking/CustomerTrackingMap';

import {
    Header,
    Section,
    ErrorRow,
    Timeline,
    Small,
    Loading,
    Photo,
} from '../../components/booking/BookingDetailUI';

import {
    upper,
    timeline,
    worker,
} from '../../utils/bookingDetailUtils';


// ============================================================
// CONSTANTS
// ============================================================

const COLORS = {
    navy: '#2F416D',
    teal: '#587C8D',
    sky: '#CBD9E6',
    text: '#334155',
    secondary: '#64748B',
    border: '#EDF0F3',
    background: '#F2F4F7',
    white: '#FFFFFF',
};


// ============================================================
// BOOKING TRACKING SCREEN
// ============================================================

export default function BookingTrackingScreen({
    route,
    navigation,
}: NativeStackScreenProps<
    UserStackParamList,
    'UserBookingTracking'
>) {
    const id = route.params.bookingId;

    const { user } = useAuth();

    const d = useBookingDetail(id, false);

    const b = d.booking;


    // ========================================================
    // KIỂM TRA DỮ LIỆU VÀ QUYỀN TRUY CẬP
    // ========================================================

    if (
        !b ||
        !user?.authId ||
        Number(b.customerId) !== Number(user.authId)
    ) {
        return (
            <UserLayout
                backgroundColor={COLORS.background}
                keyboardAvoiding={false}
            >
                <View className="flex-1">
                    <Header
                        title="Theo dõi đơn đặt"
                        onBack={() => navigation.goBack()}
                        onRefresh={d.refresh}
                    />

                    {d.loading ? (
                        <Loading />
                    ) : (
                        <Section>
                            <ErrorRow
                                text={
                                    d.error ||
                                    'Không thể truy cập đơn đặt này.'
                                }
                                retry={d.refresh}
                            />
                        </Section>
                    )}
                </View>
            </UserLayout>
        );
    }


    // ========================================================
    // DỮ LIỆU HIỂN THỊ
    // ========================================================

    const status = upper(b.status);

    const isLiveTracking =
        status === 'ON_THE_WAY';

    const person = worker(b, null);

    const events = timeline(
        b,
        d.extras.events ?? [],
    );


    // ========================================================
    // SAO CHÉP MÃ ĐƠN
    // ========================================================

    const copyBookingId = () => {
        void Clipboard.setStringAsync(
            String(id),
        );
    };


    // ========================================================
    // BẢN ĐỒ THEO DÕI
    // ========================================================

    const renderTrackingMap = () => (
        <Section>
            {/* Tiêu đề và mã đơn */}

            <View className="flex-row items-center justify-between gap-2">
                <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">
                    {isLiveTracking
                        ? 'Bản đồ theo dõi'
                        : 'Địa điểm thực hiện'}
                </Text>

                <Pressable
                    onPress={copyBookingId}
                    accessibilityLabel="Sao chép mã đơn"
                    hitSlop={8}
                    className="flex-row items-center gap-1.5"
                >
                    <Text className="text-[11px] text-[#587C8D]">
                        #{id}
                    </Text>

                    <Copy
                        size={12}
                        color={COLORS.teal}
                    />
                </Pressable>
            </View>


            {/* Bản đồ */}

            <View className="overflow-hidden rounded-md border border-slate-200">
                <CustomerTrackingMap
                    booking={b}
                    focused={d.focused}
                />
            </View>


            {/* Địa chỉ thực hiện */}

            <View className="flex-row items-start gap-2 pt-1">
                <View className="mt-0.5">
                    <MapPin
                        size={15}
                        color={COLORS.teal}
                    />
                </View>

                <View className="flex-1 gap-0.5">
                    <Text className="text-[12px] leading-[18px] text-[#334155]">
                        {b.serviceAddress ||
                            'Chưa có địa chỉ thực hiện'}
                    </Text>

                    {!!b.addressNote && (
                        <Text className="text-[11px] leading-4 text-[#64748B]">
                            Ghi chú: {b.addressNote}
                        </Text>
                    )}
                </View>
            </View>


            {/* Trạng thái hoàn thành */}

            {status === 'COMPLETED' && (
                <View className="border-t border-slate-100 pt-2">
                    <Text className="text-[11px] leading-4 text-[#36816B]">
                        Dịch vụ đã hoàn thành tại địa điểm này.
                    </Text>
                </View>
            )}
        </Section>
    );


    // ========================================================
    // NGƯỜI THỰC HIỆN
    // ========================================================

    const renderPerformer = () => {
        if (!person.hasPerformer) {
            return null;
        }

        return (
            <Section>
                <View className="flex-row items-center gap-2.5">
                    {/* Ảnh đại diện */}

                    <View className="h-9 w-9 overflow-hidden rounded-full">
                        <Photo
                            path={person.avatar}
                            avatar
                        />
                    </View>


                    {/* Thông tin người thực hiện */}

                    <View className="flex-1 gap-0.5">
                        <Text className="text-[11px] text-[#64748B]">
                            Người thực hiện
                        </Text>

                        <Text className="text-[13px] font-medium leading-[18px] text-[#334155]">
                            {person.name}
                        </Text>
                    </View>


                    {/* Vai trò */}

                    <Text className="max-w-[35%] text-right text-[11px] text-[#64748B]">
                        {person.role}
                    </Text>
                </View>
            </Section>
        );
    };


    // ========================================================
    // LỊCH SỬ HOẠT ĐỘNG
    // ========================================================

    const renderTimeline = () => (
        <Section>
            {/* Tiêu đề */}

            <View className="flex-row items-center justify-between gap-2 border-b border-slate-100 pb-2">
                <Text className="flex-1 text-[14px] font-semibold text-[#2F416D]">
                    Lịch sử hoạt động
                </Text>

                <Text className="text-[11px] text-[#64748B]">
                    {events.length} hoạt động
                </Text>
            </View>


            {/* Lỗi tải dữ liệu */}

            {!!d.errors.events && (
                <ErrorRow
                    text={d.errors.events}
                    retry={d.refresh}
                />
            )}


            {/* Đang tải */}

            {!d.ready.events &&
                !d.errors.events && (
                    <Small>
                        Đang tải lịch sử hoạt động...
                    </Small>
                )}


            {/* Timeline */}

            {events.length > 0 ? (
                <View className="pt-1">
                    <Timeline events={events} />
                </View>
            ) : d.ready.events &&
                !d.errors.events ? (
                    <View className="items-center py-5">
                        <Small>
                            Chưa có lịch sử hoạt động.
                        </Small>
                    </View>
                ) : null}
        </Section>
    );


    // ========================================================
    // MAIN RENDER
    // ========================================================

    return (
        <UserLayout
            backgroundColor={COLORS.background}
            keyboardAvoiding={false}
        >
            <View className="flex-1">

                {/* Header */}

                <Header
                    title="Theo dõi đơn đặt"
                    onBack={() => navigation.goBack()}
                    onRefresh={d.refresh}
                />


                {/* Nội dung */}

                <ScrollView
                    className="flex-1"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                    contentContainerStyle={{
                        paddingBottom: 20,
                    }}
                >
                    {/* Bản đồ */}

                    {renderTrackingMap()}


                    {/* Người thực hiện */}

                    {renderPerformer()}


                    {/* Lịch sử hoạt động */}

                    {renderTimeline()}


                    {/* Lỗi chung */}

                    {!!d.error && (
                        <Section>
                            <ErrorRow
                                text={d.error}
                                retry={d.refresh}
                            />
                        </Section>
                    )}
                </ScrollView>
            </View>
        </UserLayout>
    );
}