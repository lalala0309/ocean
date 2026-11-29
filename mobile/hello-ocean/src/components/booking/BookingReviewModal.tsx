import { useRef, useState } from "react";
import { Modal, View, Text, Pressable, ScrollView, TextInput, Image, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Star, X } from "lucide-react-native";
import * as ImagePicker from "expo-image-picker";
import { loadBookingDetail, type BookingDetail } from "../../api/BookingApi";
import { useAuth } from "../../hooks/useAuth";
import { createReview, getReviewEligibility, type ReviewResponse } from "../../api/ReviewApi";
type ReviewFile = {
    uri: string;
    name: string;
    type: string;
};
type Props = {
    booking: BookingDetail;
    eligible: boolean;
    onClose: () => void;
    onSuccess: (review: ReviewResponse) => void;
    onConflict: () => void;
};
export default function BookingReviewModal({ booking, eligible, onClose, onSuccess, onConflict }: Props) {
    const { user } = useAuth();
    const [rating, setRating] = useState(0);
    const [comment, setComment] = useState("");
    const [files, setFiles] = useState<ReviewFile[]>([]);
    const [busy, setBusy] = useState(false);
    const [picking, setPicking] = useState(false);
    const [error, setError] = useState("");
    const lock = useRef(false);
    const choose = async () => {
        if (lock.current)
            return;
        lock.current = true;
        setPicking(true);
        try {
            const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (!permission.granted) {
                setError("Vui lòng cho phép truy cập thư viện ảnh.");
                return;
            }
            const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"] as any, allowsMultipleSelection: true, quality: 0.85 });
            if (!result.canceled)
                setFiles(prev => {
                    const map = new Map(prev.map(f => [f.uri, f]));
                    result.assets.forEach((a, i) => map.set(a.uri, { uri: a.uri, name: a.fileName ?? `review-${Date.now()}-${i}.jpg`, type: a.mimeType ?? "image/jpeg" }));
                    return Array.from(map.values());
                });
        }
        catch {
            setError("Không thể chọn ảnh.");
        }
        finally {
            lock.current = false;
            setPicking(false);
        }
    };
    const submit = async () => {
        if (lock.current)
            return;
        if (!rating) {
            setError("Vui lòng chọn số sao.");
            return;
        }
        if (!eligible || String(booking.status).toUpperCase() !== "COMPLETED") {
            setError("Đơn chưa đủ điều kiện đánh giá hoặc trạng thái chưa được xác minh.");
            return;
        }
        lock.current = true;
        setBusy(true);
        setError("");
        try {
            const fresh = await loadBookingDetail(Number(booking.bookingId));
            if (!user?.authId || Number(fresh.customerId) !== Number(user.authId) || String(fresh.status).toUpperCase() !== 'COMPLETED')
                throw new Error('Đơn không đủ điều kiện đánh giá.');
            const eligibility = await getReviewEligibility(Number(booking.bookingId));
            if (eligibility.reviewed) {
                onConflict();
                return;
            }
            if (!eligibility.canReview) {
                throw new Error(eligibility.reviewExpired ? "Đã hết thời hạn đánh giá dịch vụ." : "Đơn không đủ điều kiện đánh giá.");
            }
            const data = await createReview({ bookingId: Number(booking.bookingId), rating, comment: comment.trim(), images: files });
            onSuccess(data);
        }
        catch (err: any) {
            setError(err?.response?.data?.message || err?.response?.data?.detail || err?.message || "Không thể gửi đánh giá. Vui lòng thử lại.");
            if (err?.response?.status === 409) {
                try {
                    const result = await getReviewEligibility(Number(booking.bookingId));
                    if (result.reviewed)
                        onConflict();
                }
                catch { /* giữ thông báo lỗi gốc */ }
            }
        }
        finally {
            lock.current = false;
            setBusy(false);
        }
    };
    return <Modal
            visible
            transparent
            animationType="slide"
            onRequestClose={() => {
            if (!lock.current)
                onClose();
        }}
        >
        <KeyboardAvoidingView
                    style={{ flex: 1 }}
                    behavior={Platform.OS === "ios" ? "padding" : undefined}
                >
                <SafeAreaView edges={["top", "bottom"]} className="flex-1 justify-end bg-black/40">
                    <View className="max-h-[90%] rounded-t-[24px] bg-white p-4" style={{ flexShrink: 1 }}>
            <View className="flex-row items-center justify-between border-b border-slate-100 pb-3">
                                <Text className="text-[15px] font-bold text-[#2F416D]">Đánh giá dịch vụ</Text>
                                <Pressable disabled={busy || picking} onPress={onClose}>
                                    <X size={20} color="#64748B"/>
                                </Pressable>
                            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 1 }}>
                <Text className="mt-3 text-[12px] font-bold text-[#172033]">{booking.serviceName} • #{booking.bookingId}</Text>
                <Text className="mt-1 text-[11px] text-slate-500">{booking.packageName}</Text>
                <View className="my-4 flex-row justify-center">
                                        {[1, 2, 3, 4, 5].map(n => <Pressable
                                            key={n}
                                            disabled={busy}
                                            onPress={() => setRating(n)}
                                            accessibilityLabel={`${n} sao`}
                                            className="p-2"
                                        >
                                            <Star size={30} color="#F59E0B" fill={n <= rating ? "#F59E0B" : "transparent"}/>
                                        </Pressable>)}
                                    </View>
                <TextInput
                                        editable={!busy}
                                        value={comment}
                                        onChangeText={setComment}
                                        placeholder="Chia sẻ trải nghiệm của bạn..."
                                        placeholderTextColor="#94A3B8"
                                        multiline
                                        textAlignVertical="top"
                                        className="min-h-[100px] rounded-xl border border-slate-200 p-3 text-[12px] text-[#172033]"
                                    />
                <Text className="mb-2 mt-3 text-[11px] font-semibold text-slate-500">Ảnh đánh giá ({files.length})</Text>
                <View className="flex-row flex-wrap">
                                        {files.map(f => <View key={f.uri} className="mb-2 mr-2 h-16 w-16">
                                            <Image source={{ uri: f.uri }} className="h-full w-full rounded-lg"/>
                                            <Pressable
                                            disabled={busy || picking}
                                            onPress={() => setFiles(prev => prev.filter(x => x.uri !== f.uri))}
                                            className="absolute right-0 top-0 rounded-full bg-black/60 p-1"
                                        >
                                            <X size={12} color="white"/>
                                        </Pressable>
                                        </View>)}
                                        <Pressable
                                            disabled={busy || picking}
                                            onPress={() => void choose()}
                                            className="h-16 w-16 items-center justify-center rounded-lg border border-dashed border-slate-300"
                                        >
                                            <Text className="text-xl text-slate-500">+</Text>
                                            <Text className="text-[10px] text-slate-500">Thêm ảnh</Text>
                                        </Pressable>
                                    </View>
                {!!error && <Text className="mt-2 text-[11px] text-rose-600">{error}</Text>}
                {!eligible && <Text className="mt-2 text-[11px] text-amber-700">Trạng thái đánh giá chưa được xác minh. Vui lòng đóng và kiểm tra lại.</Text>}
            </ScrollView>
            <Pressable
                                    disabled={busy || picking || !eligible || !rating}
                                    onPress={() => void submit()}
                                    className={`mt-3 h-11 items-center justify-center rounded-xl ${busy || picking || !eligible || !rating ? "bg-slate-400" : "bg-[#2F416D]"}`}
                                >
                                <Text className="text-[12px] font-bold text-white">
                                    {busy ? "Đang gửi..." : "Gửi đánh giá"}
                                </Text>
                            </Pressable>
        </View>
                </SafeAreaView>
            </KeyboardAvoidingView>
    </Modal>;
}
