
// ============================================================
// CẤU HÌNH MÚI GIỜ
// ============================================================

// Múi giờ hiển thị và xử lý lịch nghiệp vụ.
export const DISPLAY_TIME_ZONE = "Asia/Ho_Chi_Minh";

// Offset dữ liệu thời gian hệ thống trả về từ Backend.
export const API_TIMESTAMP_OFFSET =
    import.meta.env.VITE_API_TIMESTAMP_OFFSET ||
    (import.meta.env.DEV ? "+07:00" : "Z");

// Offset của thời gian đặt trước theo lịch nghiệp vụ.
export const BOOKING_SCHEDULE_OFFSET =
    import.meta.env.VITE_BOOKING_SCHEDULE_OFFSET ||
    "+07:00";


// ============================================================
// CẤU HÌNH ĐỊNH DẠNG NGÀY GIỜ
// ============================================================

// Định dạng đầy đủ ngày và giờ.
const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
    timeZone: DISPLAY_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

// Định dạng ngày tháng năm.
const DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
    timeZone: DISPLAY_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
});

// Định dạng giờ và phút.
const TIME_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
    timeZone: DISPLAY_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
});

// Tách thành phần ngày giờ theo múi giờ nghiệp vụ.
const BUSINESS_PARTS_FORMATTER = new Intl.DateTimeFormat("en-GB", {
    timeZone: DISPLAY_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
});

// Định dạng ngày ngắn dùng trong hội thoại và thông báo.
const SHORT_DATE_FORMATTER = new Intl.DateTimeFormat("vi-VN", {
    timeZone: DISPLAY_TIME_ZONE,
    day: "2-digit",
    month: "2-digit",
});


// ============================================================
// KIỂM TRA DỮ LIỆU THỜI GIAN
// ============================================================

// Kiểm tra offset múi giờ được cấu hình.
function isValidOffset(offset) {
    if (offset === "LOCAL") {
        return true;
    }

    if (typeof offset !== "string") {
        return false;
    }

    if (offset.toUpperCase() === "Z") {
        return true;
    }

    const match = offset.match(/^([+-])(\d{2}):(\d{2})$/);

    if (!match) {
        return false;
    }

    const hours = Number(match[2]);
    const minutes = Number(match[3]);

    return hours <= 23 && minutes <= 59;
}

// Kiểm tra đối tượng Date hợp lệ.
function isValidDate(date) {
    return (
        date instanceof Date &&
        Number.isFinite(date.getTime())
    );
}


// ============================================================
// CHUYỂN ĐỔI DỮ LIỆU THỜI GIAN
// ============================================================

// Chuyển đổi dữ liệu thời gian từ API thành Date.
export function parseApiDateTime(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    if (value == null || value === "") {
        return null;
    }

    // Date và timestamp dạng số đã biểu diễn thời điểm tuyệt đối.
    if (
        value instanceof Date ||
        typeof value === "number"
    ) {
        const date = new Date(value);

        return isValidDate(date)
            ? date
            : null;
    }

    if (typeof value !== "string") {
        return null;
    }

    let normalized = value
        .trim()
        .replace(" ", "T");

    if (!normalized) {
        return null;
    }

    // Ngày không có giờ được hiểu là đầu ngày nghiệp vụ.
    if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
        normalized = `${normalized}T00:00:00`;

        offset = BOOKING_SCHEDULE_OFFSET;
    }

    // Chuẩn hóa phần giây có độ chính xác cao từ Java.
    normalized = normalized.replace(
        /(\.\d{3})\d+/,
        "$1"
    );

    // Kiểm tra timestamp đã chứa thông tin múi giờ.
    const hasTimezone =
        /(?:Z|[+-]\d{2}:?\d{2})$/i.test(normalized);

    // Chỉ sử dụng offset mặc định khi API chưa cung cấp offset.
    if (!hasTimezone && !isValidOffset(offset)) {
        return null;
    }

    const timestamp =
        hasTimezone || offset === "LOCAL"
            ? normalized
            : `${normalized}${offset}`;

    const date = new Date(timestamp);

    return isValidDate(date)
        ? date
        : null;
}

// Chuyển dữ liệu thời gian từ API thành milliseconds.
export function parseApiTimestamp(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    return date
        ? date.getTime()
        : NaN;
}


// ============================================================
// ĐỊNH DẠNG NGÀY GIỜ
// ============================================================

// Định dạng đầy đủ ngày giờ theo múi giờ Việt Nam.
export function formatApiDateTime(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    return date
        ? DATE_TIME_FORMATTER.format(date)
        : "—";
}

// Định dạng ngày tháng năm theo múi giờ Việt Nam.
export function formatApiDate(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    return date
        ? DATE_FORMATTER.format(date)
        : "—";
}

// Định dạng giờ và phút theo múi giờ Việt Nam.
export function formatApiTime(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    return date
        ? TIME_FORMATTER.format(date)
        : "—";
}

// Định dạng ngày và tháng dạng ngắn.
export function formatApiShortDate(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    return date
        ? SHORT_DATE_FORMATTER.format(date)
        : "—";
}


// ============================================================
// NGÀY GIỜ NGHIỆP VỤ
// ============================================================

// Tách các thành phần ngày giờ theo múi giờ Việt Nam.
export function getBusinessDateParts(
    value = Date.now(),
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(value, offset);

    if (!date) {
        return null;
    }

    const parts = BUSINESS_PARTS_FORMATTER
        .formatToParts(date)
        .filter((part) => part.type !== "literal");

    return Object.fromEntries(
        parts.map((part) => [
            part.type,
            part.value,
        ])
    );
}

// Lấy ngày nghiệp vụ dưới dạng yyyy-MM-dd.
export function getBusinessDateKey(
    value = Date.now(),
    offset = API_TIMESTAMP_OFFSET
) {
    const parts = getBusinessDateParts(
        value,
        offset
    );

    if (!parts) {
        return "";
    }

    return `${parts.year}-${parts.month}-${parts.day}`;
}

// Lấy ngày hiện tại theo múi giờ nghiệp vụ.
export function getBusinessToday() {
    return getBusinessDateKey(Date.now());
}

// Cộng hoặc trừ số ngày trên lịch nghiệp vụ.
export function addBusinessDays(
    dateKey,
    days
) {
    if (
        typeof dateKey !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(dateKey) ||
        !Number.isInteger(days)
    ) {
        return "";
    }

    // Sử dụng UTC để tính toán ngày lịch, không phụ thuộc máy người dùng.
    const date = new Date(
        `${dateKey}T00:00:00Z`
    );

    if (
        !isValidDate(date) ||
        date.toISOString().slice(0, 10) !== dateKey
    ) {
        return "";
    }

    date.setUTCDate(
        date.getUTCDate() + days
    );

    return isValidDate(date)
        ? date.toISOString().slice(0, 10)
        : "";
}

// Lấy ngày hôm qua theo múi giờ nghiệp vụ.
export function getBusinessYesterday() {
    return addBusinessDays(
        getBusinessToday(),
        -1
    );
}

// Tạo chuỗi LocalDateTime nghiệp vụ từ một thời điểm.
export function toBusinessLocalDateTime(
    value = Date.now(),
    offset = API_TIMESTAMP_OFFSET
) {
    const parts = getBusinessDateParts(
        value,
        offset
    );

    if (!parts) {
        return "";
    }

    const {
        year,
        month,
        day,
        hour,
        minute,
        second,
    } = parts;

    return (
        `${year}-${month}-${day}` +
        `T${hour}:${minute}:${second}`
    );
}

// Tạo mốc đầu ngày nghiệp vụ gửi lên Backend.
export function toBusinessStartOfDay(dateKey) {
    const validDateKey = addBusinessDays(
        dateKey,
        0
    );

    return validDateKey
        ? `${validDateKey}T00:00:00`
        : "";
}

// Tạo khoảng thời gian bao gồm ngày bắt đầu và ngày kết thúc.
export function createBusinessDateRange(
    startDate,
    endDate
) {
    const from = toBusinessStartOfDay(
        startDate
    );

    const to = toBusinessStartOfDay(
        addBusinessDays(endDate, 1)
    );

    if (!from || !to || from >= to) {
        return null;
    }

    return {
        from,
        to,
    };
}


// ============================================================
// SO SÁNH NGÀY NGHIỆP VỤ
// ============================================================

// Kiểm tra hai thời điểm có thuộc cùng ngày nghiệp vụ.
export function isSameBusinessDay(
    firstValue,
    secondValue,
    firstOffset = API_TIMESTAMP_OFFSET,
    secondOffset = API_TIMESTAMP_OFFSET
) {
    const firstDate = getBusinessDateKey(
        firstValue,
        firstOffset
    );

    const secondDate = getBusinessDateKey(
        secondValue,
        secondOffset
    );

    return (
        Boolean(firstDate) &&
        Boolean(secondDate) &&
        firstDate === secondDate
    );
}

// Kiểm tra thời điểm có thuộc ngày hôm nay.
export function isBusinessToday(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const dateKey = getBusinessDateKey(
        value,
        offset
    );

    return (
        Boolean(dateKey) &&
        dateKey === getBusinessToday()
    );
}

// Kiểm tra thời điểm có thuộc ngày hôm qua.
export function isBusinessYesterday(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const dateKey = getBusinessDateKey(
        value,
        offset
    );

    return (
        Boolean(dateKey) &&
        dateKey === getBusinessYesterday()
    );
}


// ============================================================
// NHÃN NGÀY VÀ THỜI GIAN TƯƠNG ĐỐI
// ============================================================

// Định dạng nhãn ngày dùng khi phân nhóm tin nhắn.
export function formatBusinessDayLabel(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(
        value,
        offset
    );

    if (!date) {
        return "—";
    }

    if (isBusinessToday(date)) {
        return "Hôm nay";
    }

    if (isBusinessYesterday(date)) {
        return "Hôm qua";
    }

    return formatApiDate(date);
}

// Định dạng thời gian tin nhắn trong danh sách hội thoại.
export function formatConversationTime(
    value,
    offset = API_TIMESTAMP_OFFSET
) {
    const date = parseApiDateTime(
        value,
        offset
    );

    if (!date) {
        return "—";
    }

    if (isBusinessToday(date)) {
        return formatApiTime(date);
    }

    if (isBusinessYesterday(date)) {
        return "Hôm qua";
    }

    const currentYear =
        getBusinessDateParts(Date.now())?.year;

    const messageYear =
        getBusinessDateParts(date)?.year;

    return currentYear === messageYear
        ? formatApiShortDate(date)
        : formatApiDate(date);
}

// Định dạng thời gian đã trôi qua từ timestamp của Backend.
export function formatRelativeTime(
    value,
    nowMs = Date.now(),
    offset = API_TIMESTAMP_OFFSET
) {
    const timestamp = parseApiTimestamp(
        value,
        offset
    );

    if (
        !Number.isFinite(timestamp) ||
        !Number.isFinite(nowMs)
    ) {
        return "—";
    }

    const elapsedMs = Math.max(
        0,
        nowMs - timestamp
    );

    const seconds = Math.floor(
        elapsedMs / 1000
    );

    const minutes = Math.floor(
        seconds / 60
    );

    const hours = Math.floor(
        minutes / 60
    );

    const days = Math.floor(
        hours / 24
    );

    if (seconds < 60) {
        return "Vừa xong";
    }

    if (minutes < 60) {
        return `${minutes} phút trước`;
    }

    if (hours < 24) {
        return `${hours} giờ trước`;
    }

    if (days < 7) {
        return `${days} ngày trước`;
    }

    return formatApiDate(timestamp);
}


// ============================================================
// THỜI GIAN ĐẶT DỊCH VỤ
// ============================================================

// Xác định offset phù hợp với loại đơn dịch vụ.
export function getBookingTimeOffset(bookingType) {
    const type = String(
        bookingType || "INSTANT"
    )
        .trim()
        .toUpperCase();

    return type === "SCHEDULED"
        ? BOOKING_SCHEDULE_OFFSET
        : API_TIMESTAMP_OFFSET;
}

// Chuyển đổi thời gian hẹn thực hiện dịch vụ thành Date.
export function parseBookingScheduledTime(
    value,
    bookingType
) {
    return parseApiDateTime(
        value,
        getBookingTimeOffset(bookingType)
    );
}

// Chuyển thời gian hẹn thực hiện dịch vụ thành milliseconds.
export function parseBookingScheduledTimestamp(
    value,
    bookingType
) {
    return parseApiTimestamp(
        value,
        getBookingTimeOffset(bookingType)
    );
}

// Định dạng thời gian hẹn thực hiện dịch vụ.
export function formatBookingScheduledTime(
    value,
    bookingType
) {
    return formatApiDateTime(
        value,
        getBookingTimeOffset(bookingType)
    );
}

// Định dạng riêng ngày và giờ thực hiện dịch vụ.
export function formatBookingScheduledParts(
    value,
    bookingType
) {
    const offset = getBookingTimeOffset(
        bookingType
    );

    return {
        date: formatApiDate(value, offset),
        time: formatApiTime(value, offset),
    };
}


// ============================================================
// KIỂM TRA THỜI HẠN
// ============================================================

// Kiểm tra thời điểm đã hết hạn.
export function isApiDateTimeExpired(
    value,
    nowMs = Date.now()
) {
    const timestamp = parseApiTimestamp(value);

    return (
        Number.isFinite(timestamp) &&
        timestamp <= nowMs
    );
}

// Tính thời gian còn lại theo milliseconds.
export function getApiRemainingMs(
    value,
    nowMs = Date.now()
) {
    const timestamp = parseApiTimestamp(value);

    if (!Number.isFinite(timestamp)) {
        return 0;
    }

    return Math.max(
        0,
        timestamp - nowMs
    );
}
