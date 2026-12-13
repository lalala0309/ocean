import React, { useState, useRef } from 'react';

import {
    View,
    Text,
    Pressable,
    Image,
    Modal,
    ActivityIndicator,
    PanResponder,
    Animated,
    useWindowDimensions,
} from 'react-native';

import {
    ArrowLeft,
    RefreshCw,
    Check,
    UserRound,
    X,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react-native';

import {
    resolveComplaintAssetUrl,
} from '../../api/ComplaintApi';

import {
    date,
    STATUS,
    type TimelineEvent,
} from '../../utils/bookingDetailUtils';


// ============================================================
// HEADER
// ============================================================

// Thanh tiêu đề và các thao tác điều hướng.
export function Header({
    title,
    onBack,
    onRefresh,
}: {
    title: string;
    onBack: () => void;
    onRefresh: () => void;
}) {
    return (
        <View className="h-12 flex-row items-center gap-3 border-b border-slate-200 bg-white px-3">
            <Pressable
                onPress={onBack}
                hitSlop={10}
            >
                <ArrowLeft
                    color="#2F416D"
                    size={21}
                />
            </Pressable>

            <Text className="flex-1 text-[17px] font-semibold text-[#2F416D]">
                {title}
            </Text>

            <Pressable
                onPress={onRefresh}
                hitSlop={10}
            >
                <RefreshCw
                    size={18}
                    color="#587C8D"
                />
            </Pressable>
        </View>
    );
}


// ============================================================
// SECTION
// ============================================================

// Khối nội dung dùng chung trong trang chi tiết đơn.
export function Section({
    title,
    children,
}: {
    title?: string;
    children: React.ReactNode;
}) {
    return (
        <View className="mb-1.5 gap-2 bg-white px-3 py-3">
            {!!title && (
                <Text className="text-[14px] font-bold text-[#2F416D]">
                    {title}
                </Text>
            )}

            {children}
        </View>
    );
}


// ============================================================
// INFORMATION LINE
// ============================================================

// Hiển thị thông tin theo dạng nhãn và giá trị.
export function Line({
    label,
    value,
}: {
    label: string;
    value: unknown;
}) {
    return (
        <View className="flex-row items-start gap-3">
            <Text className="max-w-[45%] text-[12px] text-[#587C8D]">
                {label}
            </Text>

            <Text
                selectable
                className="flex-1 text-right text-[12px] text-slate-700"
            >
                {value == null || value === ''
                    ? '—'
                    : String(value)}
            </Text>
        </View>
    );
}


// ============================================================
// SMALL TEXT
// ============================================================

// Văn bản phụ và thông tin mô tả ngắn.
export function Small({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <Text className="text-[12px] leading-5 text-[#587C8D]">
            {children}
        </Text>
    );
}


// ============================================================
// ERROR ROW
// ============================================================

// Hiển thị thông báo lỗi và cho phép tải lại dữ liệu.
export function ErrorRow({
    text,
    retry,
}: {
    text: string;
    retry: () => void;
}) {
    return (
        <Pressable onPress={retry}>
            <Text className="text-[12px] text-rose-600">
                {text} · Thử lại
            </Text>
        </Pressable>
    );
}


// ============================================================
// ACTION BUTTON
// ============================================================

// Nút thao tác dùng chung cho các nghiệp vụ của đơn đặt.
export function Action({
    label,
    onPress,
    primary = false,
    disabled = false,
}: {
    label: string;
    onPress: () => void;
    primary?: boolean;
    disabled?: boolean;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            disabled={disabled}
            onPress={onPress}
            className={`min-h-[44px] flex-1 items-center justify-center rounded-md border px-2 py-2 ${
                disabled
                    ? 'border-slate-200 bg-slate-100'
                    : primary
                        ? 'border-[#2F416D] bg-[#2F416D]'
                        : 'border-[#CBD9E6] bg-white'
            }`}
        >
            <Text
                className={`text-center text-[12px] font-semibold ${
                    disabled
                        ? 'text-slate-400'
                        : primary
                            ? 'text-white'
                            : 'text-[#2F416D]'
                }`}
            >
                {label}
            </Text>
        </Pressable>
    );
}


// ============================================================
// LOADING
// ============================================================

// Hiển thị trạng thái đang tải thông tin.
export function Loading() {
    return (
        <View className="flex-1 items-center justify-center">
            <ActivityIndicator color="#2F416D" />

            <Small>
                Đang tải thông tin...
            </Small>
        </View>
    );
}


// ============================================================
// STATUS BANNER
// ============================================================

// Hiển thị trạng thái hiện tại và lý do liên quan đến đơn.
export function Banner({
    status,
    reason,
}: {
    status: string;
    reason?: string;
}) {
    return (
        <View className="bg-[#2F416D] px-3 py-4">
            <Text className="text-[17px] font-bold text-white">
                {STATUS[status] ?? status}
            </Text>

            {!!reason && (
                <Text className="mt-1 text-[12px] text-white">
                    {reason}
                </Text>
            )}
        </View>
    );
}


// ============================================================
// BOOKING PROGRESS
// ============================================================

// Hiển thị các giai đoạn thực hiện đơn dịch vụ.
export function Progress({
    status,
}: {
    status: string;
}) {
    const names = [
        'Chờ xác nhận',
        'Xác nhận',
        'Đang đến',
        'Đã đến',
        'Thực hiện',
        'Hoàn tất',
    ];

    const statusSteps: Record<string, number> = {
        PENDING: 0,
        CONFIRMED: 1,
        ASSIGNED: 1,
        ON_THE_WAY: 2,
        ARRIVAL_CONFIRMING: 3,
        ARRIVED: 3,
        START_WORK_CONFIRMING: 3,
        IN_PROGRESS: 4,
        COMPLETION_CONFIRMING: 4,
        COMPLETED: 5,
    };

    const current = statusSteps[status];

    // Đơn chưa thanh toán không hiển thị tiến trình thực hiện.
    if (status === 'PENDING_PAYMENT') {
        return (
            <View className="rounded-md bg-amber-50 p-2">
                <Text className="text-[12px] text-amber-800">
                    Đơn đang chờ thanh toán trước khi gửi
                    nhà cung cấp xác nhận.
                </Text>
            </View>
        );
    }

    if (current == null) {
        return null;
    }

    return (
        <View className="flex-row items-start py-1">
            {names.map((name, index) => (
                <View
                    key={name}
                    className="flex-1 items-center gap-1"
                >
                    <View className="w-full flex-row items-center">

                        {/* Đường nối bên trái */}

                        <View
                            className={`h-px flex-1 ${
                                index === 0
                                    ? 'bg-transparent'
                                    : index <= current
                                        ? 'bg-[#587C8D]'
                                        : 'bg-slate-200'
                            }`}
                        />

                        {/* Mốc tiến trình */}

                        <View
                            className={`h-6 w-6 items-center justify-center rounded-full border ${
                                index <= current
                                    ? 'border-[#2F416D] bg-[#2F416D]'
                                    : 'border-slate-200 bg-white'
                            }`}
                        >
                            {index < current ||
                            status === 'COMPLETED' ? (
                                <Check
                                    size={12}
                                    color="white"
                                />
                            ) : (
                                <Text
                                    className={`text-[10px] ${
                                        index === current
                                            ? 'text-white'
                                            : 'text-slate-400'
                                    }`}
                                >
                                    {index + 1}
                                </Text>
                            )}
                        </View>

                        {/* Đường nối bên phải */}

                        <View
                            className={`h-px flex-1 ${
                                index === names.length - 1
                                    ? 'bg-transparent'
                                    : index < current
                                        ? 'bg-[#587C8D]'
                                        : 'bg-slate-200'
                            }`}
                        />
                    </View>

                    {/* Tên giai đoạn */}

                    <Text
                        className={`text-center text-[10px] ${
                            index <= current
                                ? 'text-[#2F416D]'
                                : 'text-slate-400'
                        }`}
                    >
                        {name}
                    </Text>
                </View>
            ))}
        </View>
    );
}


// ============================================================
// BOOKING TIMELINE
// ============================================================

// Hiển thị lịch sử thay đổi trạng thái và hoạt động của đơn.
export function Timeline({
    events,
}: {
    events: TimelineEvent[];
}) {
    return (
        <View>
            {events.length > 0 ? (
                events.map((event, index) => (
                    <View
                        key={event.key}
                        className="min-h-[52px] flex-row gap-2"
                    >

                        {/* Mốc thời gian */}

                        <View className="w-4 items-center">
                            <View
                                className={`mt-1 h-3 w-3 rounded-full ${
                                    index === 0
                                        ? 'bg-[#2F416D]'
                                        : 'bg-slate-300'
                                }`}
                            />

                            {index < events.length - 1 && (
                                <View className="w-px flex-1 bg-slate-200" />
                            )}
                        </View>

                        {/* Nội dung hoạt động */}

                        <View className="flex-1 pb-3">
                            <Text
                                className={`text-[12px] ${
                                    index === 0
                                        ? 'font-semibold text-[#2F416D]'
                                        : 'text-slate-700'
                                }`}
                            >
                                {event.title}
                            </Text>

                            <Text className="mt-0.5 text-[11px] text-slate-400">
                                {date(event.time)}
                            </Text>

                            {!!event.description && (
                                <Small>
                                    {event.description}
                                </Small>
                            )}
                        </View>
                    </View>
                ))
            ) : (
                <Small>
                    Chưa có dữ liệu lịch sử hoạt động.
                </Small>
            )}
        </View>
    );
}


// ============================================================
// PHOTO
// ============================================================

// Hiển thị ảnh đơn lẻ và nội dung thay thế khi ảnh bị lỗi.
export function Photo({
    path,
    avatar = false,
}: {
    path?: string | null;
    avatar?: boolean;
}) {
    const uri = resolveComplaintAssetUrl(path);

    const [bad, setBad] =
        useState('');

    if (uri && bad !== uri) {
        return (
            <Image
                source={{ uri }}
                onError={() => setBad(uri)}
                resizeMode="cover"
                className="h-full w-full"
            />
        );
    }

    return (
        <View className="flex-1 items-center justify-center bg-slate-100">
            {avatar ? (
                <UserRound
                    size={20}
                    color="#587C8D"
                />
            ) : (
                <Text className="text-[10px] text-slate-400">
                    Không có ảnh
                </Text>
            )}
        </View>
    );
}


// ============================================================
// PHOTO GALLERY
// ============================================================

// Hiển thị danh sách ảnh và hỗ trợ chuyển ảnh khi xem phóng to.
export function Photos({
    paths,
    columns,
    allPaths,
}: {
    paths: string[];
    columns?: 2 | 3 | 4;
    allPaths?: string[];
}) {
    const [selectedIndex, setSelectedIndex] =
        useState<number | null>(null);

    const [containerWidth, setContainerWidth] =
        useState(0);

    // Khoảng cách giữa các ảnh.
    const imageGap = 8;

    // Danh sách đầy đủ dùng trong giao diện xem ảnh.
    const galleryPaths = allPaths ?? paths;

    const totalImages = galleryPaths.length;
    const { width } = useWindowDimensions();
    const drag = useRef(new Animated.ValueXY()).current;
    const [failedUri, setFailedUri] = useState('');

    // Tính kích thước ảnh theo chiều rộng thực tế.
    const imageSize =
        columns && containerWidth > 0
            ? Math.max(
                1,
                Math.floor(
                    (
                        containerWidth -
                        imageGap * (columns - 1)
                    ) / columns,
                ),
            )
            : 64;

    // Lấy đường dẫn ảnh đang được xem.
    const selectedPath =
        selectedIndex !== null
            ? galleryPaths[selectedIndex]
            : null;

    const selectedUri =
        resolveComplaintAssetUrl(selectedPath);

    const canPrevious =
        selectedIndex !== null &&
        selectedIndex > 0;

    const canNext =
        selectedIndex !== null &&
        selectedIndex < totalImages - 1;

    // Mở ảnh được chọn.
    const openPhoto = (path: string, index: number) => {
        const galleryIndex =
            galleryPaths[index] === path
                ? index
                : galleryPaths.indexOf(path);

        if (galleryIndex >= 0) {
            setFailedUri('');
            drag.setValue({ x: 0, y: 0 });
            setSelectedIndex(galleryIndex);
        }
    };

    // Đóng giao diện xem ảnh.
    const closePhoto = () => {
        drag.setValue({ x: 0, y: 0 });
        setSelectedIndex(null);
    };

    // Chuyển về ảnh trước.
    const previousPhoto = () => {
        setSelectedIndex((index) =>
            index !== null && index > 0
                ? index - 1
                : index,
        );
    };

    // Chuyển đến ảnh tiếp theo.
    const nextPhoto = () => {
        setSelectedIndex((index) =>
            index !== null && index < totalImages - 1
                ? index + 1
                : index,
        );
    };

    // Phân biệt thao tác vuốt ngang và vuốt xuống để đóng ảnh.
    const gestures = PanResponder.create({
        onMoveShouldSetPanResponder: (_, gesture) =>
            Math.abs(gesture.dx) > 10 || Math.abs(gesture.dy) > 10,
        onPanResponderMove: (_, gesture) => {
            if (Math.abs(gesture.dx) > Math.abs(gesture.dy)) {
                const atEdge =
                    (gesture.dx > 0 && !canPrevious) ||
                    (gesture.dx < 0 && !canNext);

                drag.setValue({
                    x: atEdge ? 0 : gesture.dx,
                    y: 0,
                });
            } else {
                drag.setValue({
                    x: 0,
                    y: Math.max(0, gesture.dy),
                });
            }
        },
        onPanResponderRelease: (_, gesture) => {
            const horizontal = Math.abs(gesture.dx) > Math.abs(gesture.dy);

            if (!horizontal && gesture.dy > 100) {
                closePhoto();
                return;
            }

            if (horizontal && Math.abs(gesture.dx) > Math.min(70, width * 0.2)) {
                if (gesture.dx < 0 && canNext) {
                    nextPhoto();
                } else if (gesture.dx > 0 && canPrevious) {
                    previousPhoto();
                }
            }

            drag.setValue({ x: 0, y: 0 });
        },
        onPanResponderTerminate: () => {
            drag.setValue({ x: 0, y: 0 });
        },
    });

    return (
        <>
            {/* Danh sách hình ảnh */}

            <View
                className="w-full flex-row flex-wrap"
                style={{
                    gap: imageGap,
                }}
                onLayout={(event) => {
                    setContainerWidth(
                        event.nativeEvent.layout.width,
                    );
                }}
            >
                {paths.map((path, index) => (
                    <Pressable
                        key={`${path}-${index}`}
                        onPress={() => openPhoto(path, index)}
                        accessibilityRole="button"
                        accessibilityLabel={`Xem ảnh ${index + 1}`}
                        className={`overflow-hidden rounded-md ${
                            columns
                                ? 'border border-slate-100 bg-slate-50'
                                : ''
                        }`}
                        style={{
                            width: imageSize,
                            height: imageSize,
                        }}
                    >
                        <Photo path={path} />
                    </Pressable>
                ))}
            </View>

            {/* Giao diện xem ảnh phóng to */}

            <Modal
                visible={selectedIndex !== null}
                transparent
                animationType="fade"
                onRequestClose={closePhoto}
            >
                <View className="flex-1 items-center justify-center bg-black">

                    {/* Hình ảnh đang được xem */}

                    <Animated.View
                        {...gestures.panHandlers}
                        style={{
                            width: '100%',
                            height: '100%',
                            alignItems: 'center',
                            justifyContent: 'center',
                            transform: drag.getTranslateTransform(),
                        }}
                    >
                        {selectedUri && failedUri !== selectedUri ? (
                            <Image
                                key={selectedUri}
                                source={{ uri: selectedUri }}
                                onError={() => setFailedUri(selectedUri)}
                                resizeMode="contain"
                                style={{ width: '100%', height: '80%' }}
                            />
                        ) : (
                            <Text className="text-[13px] text-white">
                                Không thể hiển thị hình ảnh.
                            </Text>
                        )}
                    </Animated.View>

                    {/* Nút đóng hình ảnh */}

                    <Pressable
                        onPress={closePhoto}
                        accessibilityRole="button"
                        accessibilityLabel="Đóng hình ảnh"
                        hitSlop={8}
                        className="absolute right-4 top-14 rounded-full bg-white/20 p-3"
                    >
                        <X
                            color="white"
                            size={23}
                        />
                    </Pressable>

                    {/* Điều hướng giữa các ảnh */}

                    {totalImages > 1 && (
                        <View
                            pointerEvents="box-none"
                            className="absolute left-0 right-0 flex-row items-center justify-between px-3"
                        >
                            {canPrevious ? (
                            <Pressable
                                onPress={previousPhoto}
                                disabled={!canPrevious}
                                accessibilityRole="button"
                                accessibilityLabel="Ảnh trước"
                                className={`h-10 w-10 items-center justify-center rounded-full bg-white/20 ${
                                    !canPrevious
                                        ? 'opacity-25'
                                        : ''
                                }`}
                            >
                                <ChevronLeft
                                    size={25}
                                    color="white"
                                />
                            </Pressable>

                            ) : <View className="w-10" />}

                            {canNext ? (
                            <Pressable
                                onPress={nextPhoto}
                                disabled={!canNext}
                                accessibilityRole="button"
                                accessibilityLabel="Ảnh tiếp theo"
                                className={`h-10 w-10 items-center justify-center rounded-full bg-white/20 ${
                                    !canNext
                                        ? 'opacity-25'
                                        : ''
                                }`}
                            >
                                <ChevronRight
                                    size={25}
                                    color="white"
                                />
                            </Pressable>
                            ) : <View className="w-10" />}
                        </View>
                    )}

                    {/* Số thứ tự ảnh hiện tại */}

                    {selectedIndex !== null && (
                            <View className="absolute top-16 rounded-full bg-white/20 px-4 py-2">
                                <Text className="text-[13px] font-medium text-white">
                                    {selectedIndex + 1}/{totalImages}
                                </Text>
                            </View>
                        )}
                </View>
            </Modal>
        </>
    );
}