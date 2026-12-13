import { useRef, useState } from 'react';
import {
    Modal,
    View,
    Text,
    Pressable,
    ScrollView,
    TextInput,
    Image,
    KeyboardAvoidingView,
    Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Star, X, FileText } from 'lucide-react-native';
import { Photo } from './BookingDetailUI';
import * as ImagePicker from 'expo-image-picker';
import { loadBookingDetail, type BookingDetail } from '../../api/BookingApi';
import { useAuth } from '../../hooks/useAuth';
import { createReview, getReviewEligibility, type ReviewResponse } from '../../api/ReviewApi';
import { reviewRemainingMs } from '../../utils/bookingDetailDisplay';

type ReviewFile = {
    uri: string;
    name: string;
    type: string;
};

type Props = {
    booking: BookingDetail;
    eligible: boolean;
    remainingLabel?: string;
    onClose: () => void;
    onSuccess: (review: ReviewResponse) => void;
    onConflict: () => void;
};

const RATING_LABELS = [
    'Vui lòng chọn số sao',
    'Rất không hài lòng',
    'Không hài lòng',
    'Bình thường',
    'Hài lòng',
    'Rất hài lòng',
];

export default function BookingReviewModal({
    booking,
    eligible,
    remainingLabel,
    onClose,
    onSuccess,
    onConflict,
}: Props) {
    const { user } = useAuth();
    // Mặc định 5 sao khi mở modal viết đánh giá.
    const [rating, setRating] = useState(5);
    const [comment, setComment] = useState('');
    const [files, setFiles] = useState<ReviewFile[]>([]);
    const [busy, setBusy] = useState(false);
    const [picking, setPicking] = useState(false);
    const [error, setError] = useState('');
    const lock = useRef(false);

    const choose = async () => {
        if (lock.current) return;

        lock.current = true;
        setPicking(true);

        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

            if (!permission.granted) {
                setError('Vui lòng cho phép truy cập thư viện ảnh.');
                return;
            }

            const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ['images'] as any,
                allowsMultipleSelection: true,
                quality: 0.85,
            });

            if (!result.canceled) {
                setFiles(previous => {
                    const map = new Map(previous.map(file => [file.uri, file]));

                    result.assets.forEach((asset, index) => {
                        map.set(asset.uri, {
                            uri: asset.uri,
                            name: asset.fileName ?? `review-${Date.now()}-${index}.jpg`,
                            type: asset.mimeType ?? 'image/jpeg',
                        });
                    });

                    return Array.from(map.values());
                });
            }
        } catch {
            setError('Không thể chọn ảnh.');
        } finally {
            lock.current = false;
            setPicking(false);
        }
    };

    const submit = async () => {
        if (lock.current) return;

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            setError('Vui lòng chọn số sao.');
            return;
        }

        if (!eligible || String(booking.status).toUpperCase() !== 'COMPLETED') {
            setError('Đơn chưa đủ điều kiện đánh giá hoặc trạng thái chưa được xác minh.');
            return;
        }

        lock.current = true;
        setBusy(true);
        setError('');

        const bookingId = Number(booking.bookingId);

        try {
            const fresh = await loadBookingDetail(bookingId);

            if (
                !user?.authId ||
                Number(fresh.customerId) !== Number(user.authId) ||
                String(fresh.status).toUpperCase() !== 'COMPLETED'
            ) {
                throw new Error('Đơn không đủ điều kiện đánh giá.');
            }

            const result = await getReviewEligibility(bookingId);
            const receivedAt = Date.now();
            const remaining = reviewRemainingMs({ ...result, receivedAt }, receivedAt);

            if (result.reviewed) {
                onConflict();
                return;
            }

            if (!result.canReview || result.reviewExpired || remaining === null || remaining <= 0) {
                throw new Error(
                    result.reviewExpired || remaining === 0
                        ? 'Đã hết thời hạn đánh giá dịch vụ.'
                        : 'Đơn không đủ điều kiện hoặc chưa xác định được thời hạn đánh giá.',
                );
            }

            const data = await createReview({
                bookingId,
                rating,
                comment: comment.trim(),
                images: files,
            });

            onSuccess(data);
        } catch (err: any) {
            setError(
                err?.response?.data?.message ||
                err?.response?.data?.detail ||
                err?.message ||
                'Không thể gửi đánh giá. Vui lòng thử lại.',
            );

            if (err?.response?.status === 409) {
                try {
                    const result = await getReviewEligibility(bookingId);
                    if (result.reviewed) onConflict();
                } catch {
                    // Giữ thông báo lỗi gốc.
                }
            }
        } finally {
            lock.current = false;
            setBusy(false);
        }
    };

    return (
        <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={() => {
                if (!lock.current) onClose();
            }}
        >
            <KeyboardAvoidingView
                style={{ flex: 1 }}
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            >
                <SafeAreaView
                    edges={['top', 'bottom']}
                    className="flex-1 justify-end bg-black/40"
                >
                    <View
                        className="max-h-[90%] rounded-t-[24px] bg-white p-4"
                        style={{ flexShrink: 1 }}
                    >
                        <View className="flex-row items-center justify-between border-b border-slate-100 pb-3">
                            <Text className="text-[15px] font-bold text-[#2F416D]">
                                Đánh giá dịch vụ
                            </Text>
                            <Pressable
                                disabled={busy || picking}
                                onPress={onClose}
                                accessibilityLabel="Đóng đánh giá"
                            >
                                <X size={20} color="#64748B" />
                            </Pressable>
                        </View>

                        <ScrollView
                            keyboardShouldPersistTaps="handled"
                            style={{ flexGrow: 0, flexShrink: 1 }}
                        >
                            {/* Thông tin đơn dịch vụ */}
                            <View className="mt-3 flex-row items-center rounded-xl border border-[#E7EDF5] bg-[#F6F8FB] p-2.5">
                                <View className="h-[60px] w-[60px] shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#E0E7F0] bg-[#EAF0F7]">
                                    {booking.serviceImage || booking.serviceImages?.[0] ? (
                                        <Photo
                                            path={booking.serviceImage || booking.serviceImages?.[0]}
                                        />
                                    ) : (
                                        <FileText
                                            size={24}
                                            color="#94A3B8"
                                        />
                                    )}
                                </View>

                                <View className="ml-3 flex-1">
                                    <Text className="text-[10px] font-medium text-[#718198]">
                                        Đơn dịch vụ #{booking.bookingId}
                                    </Text>

                                    <Text
                                        numberOfLines={2}
                                        className="mt-0.5 text-[13px] font-bold text-[#2F416D]"
                                    >
                                        {booking.serviceName || 'Dịch vụ'}
                                    </Text>

                                    {!!booking.packageName && (
                                        <Text
                                            numberOfLines={1}
                                            className="mt-0.5 text-[11px] text-[#64748B]"
                                        >
                                            {booking.packageName}
                                        </Text>
                                    )}

                                    <Text
                                        numberOfLines={1}
                                        className="mt-0.5 text-[11px] text-[#718198]"
                                    >
                                        {booking.providerName || 'Nhà cung cấp'}
                                    </Text>
                                </View>
                            </View>
                            {!!remainingLabel && (
                                <Text className="mt-2 text-[11px] text-[#587C8D]">
                                    {remainingLabel}
                                </Text>
                            )}

                            <Text className="mt-3 text-center text-[13px] font-medium text-[#2F416D]">
                                Bạn hài lòng với dịch vụ như thế nào?
                            </Text>
                            <View className="my-2 flex-row justify-center">
                                {[1, 2, 3, 4, 5].map(n => (
                                    <Pressable
                                        key={n}
                                        disabled={busy || !eligible}
                                        onPress={() => setRating(n)}
                                        accessibilityLabel={`${n} sao`}
                                        accessibilityRole="button"
                                        accessibilityState={{ selected: rating === n }}
                                        className="p-2"
                                    >
                                        <Star
                                            size={30}
                                            color={n <= rating ? '#FBBF24' : '#CBD5E1'}
                                            fill={n <= rating ? '#FBBF24' : 'transparent'}
                                        />
                                    </Pressable>
                                ))}
                            </View>
                            <Text className="mb-3 text-center text-[12px] text-amber-700">
                                {RATING_LABELS[rating]}
                            </Text>

                            <Text className="mb-1 text-[12px] font-medium text-[#2F416D]">
                                Nội dung đánh giá (không bắt buộc)
                            </Text>
                            <TextInput
                                editable={!busy && eligible}
                                value={comment}
                                onChangeText={setComment}
                                placeholder="Chia sẻ trải nghiệm của bạn..."
                                placeholderTextColor="#94A3B8"
                                multiline
                                textAlignVertical="top"
                                className="min-h-[100px] rounded-xl border border-slate-200 p-3 text-[12px] text-[#172033]"
                            />

                            <Text className="mb-2 mt-3 text-[11px] font-semibold text-slate-500">
                                Ảnh đánh giá ({files.length})
                            </Text>
                            <View className="flex-row flex-wrap">
                                {files.map(file => (
                                    <View key={file.uri} className="mb-2 mr-2 h-16 w-16">
                                        <Image
                                            source={{ uri: file.uri }}
                                            className="h-full w-full rounded-lg"
                                        />
                                        <Pressable
                                            disabled={busy || picking}
                                            onPress={() => setFiles(previous => previous.filter(x => x.uri !== file.uri))}
                                            accessibilityLabel="Xóa ảnh đánh giá"
                                            className="absolute right-0 top-0 rounded-full bg-black/60 p-1"
                                        >
                                            <X size={12} color="white" />
                                        </Pressable>
                                    </View>
                                ))}
                                <Pressable
                                    disabled={busy || picking || !eligible}
                                    onPress={() => void choose()}
                                    className="h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300"
                                >
                                    <Text className="text-xl text-slate-500">+</Text>
                                    <Text className="text-[10px] text-slate-500">Thêm ảnh</Text>
                                </Pressable>
                            </View>

                            {!!error && (
                                <Text className="mt-2 text-[11px] text-rose-600">{error}</Text>
                            )}
                            {!eligible && (
                                <Text className="mt-2 text-[11px] text-amber-700">
                                    Đơn không còn đủ điều kiện đánh giá. Vui lòng đóng và kiểm tra lại.
                                </Text>
                            )}
                        </ScrollView>

                        <Pressable
                            disabled={busy || picking || !eligible || !rating}
                            onPress={() => void submit()}
                            className={`mt-3 h-11 items-center justify-center rounded-xl ${
                                busy || picking || !eligible || !rating
                                    ? 'bg-slate-400'
                                    : 'bg-[#2F416D]'
                            }`}
                        >
                            <Text className="text-[12px] font-bold text-white">
                                {busy ? 'Đang gửi...' : 'Gửi đánh giá'}
                            </Text>
                        </Pressable>
                    </View>
                </SafeAreaView>
            </KeyboardAvoidingView>
        </Modal>
    );
}
