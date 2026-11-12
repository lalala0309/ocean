import apiClient from "../apiClient";

// =====================================================
// ENDPOINTS
// =====================================================

const ADMIN_SERVICE_SEARCH_ENDPOINT =
    "/api/services/admin/search";

const SERVICE_CATEGORY_ENDPOINT =
    "/api/service-categories";

const AREA_PROVINCE_ENDPOINT =
    "/api/areas/provinces";


// =====================================================
// FILE URL
// =====================================================

/*
 * Lấy origin đang được apiClient sử dụng.
 *
 * apiClient baseURL được cấu hình theo môi trường
 * thông qua cấu hình chung của frontend.
 *
 * Kết quả trả về là origin của API Gateway.
 */
const getApiOrigin = () => {
    try {
        const baseURL =
            apiClient.defaults?.baseURL || "/";

        return new URL(
            baseURL,
            window.location.origin
        ).origin;
    } catch {
        return window.location.origin;
    }
};


/*
 * Chuẩn hóa đường dẫn file được backend trả về.
 *
 * Nếu backend đã trả URL đầy đủ thì giữ nguyên.
 *
 * Nếu backend trả đường dẫn tương đối như:
 * /uploads/services/abc.jpg
 *
 * thì ghép với origin của API Gateway.
 */
export const resolveAdminServiceFileUrl = (
    value
) => {
    if (!value) {
        return "";
    }

    if (
        /^(https?:\/\/|blob:|data:)/i.test(
            value
        )
    ) {
        return value;
    }

    try {
        const origin = getApiOrigin();

        const path =
            value.startsWith("/")
                ? value
                : `/${value}`;

        return new URL(
            path,
            `${origin}/`
        ).toString();
    } catch {
        return value;
    }
};


// =====================================================
// BUSINESS CATEGORIES
// =====================================================

/*
 * Lấy danh sách loại hình kinh doanh.
 *
 * Chỉ lấy category cấp cha.
 *
 * Quy ước hiện tại:
 * parentId = null là loại hình kinh doanh do Admin quản lý.
 */
export const getAdminServiceBusinessCategories =
    async ({
        signal,
    } = {}) => {

        const response =
            await apiClient.get(
                SERVICE_CATEGORY_ENDPOINT,
                {
                    signal,
                }
            );

        const data =
            response.data;

        /*
         * Hỗ trợ các dạng response phổ biến:
         *
         * Array trực tiếp
         * Spring Page có content
         * Response wrapper có data
         */
        const items =
            Array.isArray(data)
                ? data
                : Array.isArray(data?.content)
                    ? data.content
                    : Array.isArray(data?.data)
                        ? data.data
                        : [];

        return items.filter(
            (item) =>
                item?.parentId === null
        );
    };


// =====================================================
// PROVINCES
// =====================================================

/*
 * Lấy toàn bộ tỉnh/thành từ AREA-SERVICE.
 *
 * API Gateway chịu trách nhiệm route request
 * đến AREA-SERVICE.
 */
export const getAdminServiceProvinces =
    async ({
        signal,
    } = {}) => {

        const response =
            await apiClient.get(
                AREA_PROVINCE_ENDPOINT,
                {
                    signal,
                }
            );

        return Array.isArray(
            response.data
        )
            ? response.data
            : [];
    };


// =====================================================
// COMMUNES
// =====================================================

/*
 * Lấy danh sách xã/phường thuộc tỉnh đã chọn.
 *
 * Nếu chưa chọn tỉnh thì không gọi backend.
 */
export const getAdminServiceCommunes =
    async (
        provinceCode,
        {
            signal,
        } = {}
    ) => {

        if (!provinceCode) {
            return [];
        }

        const response =
            await apiClient.get(
                `/api/areas/provinces/${provinceCode}/communes`,
                {
                    signal,
                }
            );

        return Array.isArray(
            response.data
        )
            ? response.data
            : [];
    };


// =====================================================
// ADMIN SERVICE SEARCH
// =====================================================

/*
 * Lấy danh sách dịch vụ dành cho Admin.
 *
 * Toàn bộ việc tìm kiếm, lọc, sắp xếp và phân trang
 * được thực hiện ở SERVICE-SERVICE.
 *
 * Frontend chỉ gửi những điều kiện có giá trị.
 */
export const getAdminServices =
    async ({
        keyword = "",
        parentCategoryId = null,
        minRating = null,
        minPrice = null,
        maxPrice = null,
        provinceCode = null,
        communeCode = null,
        page = 0,
        size = 10,
        signal,
    } = {}) => {

        /*
         * Các tham số phân trang luôn được gửi.
         *
         * Backend dùng Spring Pageable.
         */
        const params = {
            page,
            size,
            sort: "createdAt,desc",
        };


        // =================================================
        // KEYWORD
        // =================================================

        /*
         * Quy ước tìm kiếm:
         *
         * #1000 tìm chính xác serviceId = 1000
         *
         * 1000 tìm tên dịch vụ có chứa "1000"
         *
         * nail tìm tên dịch vụ có chứa "nail"
         */
        const trimmedKeyword =
            String(
                keyword ?? ""
            ).trim();

        if (trimmedKeyword) {
            params.keyword =
                trimmedKeyword;
        }


        // =================================================
        // BUSINESS CATEGORY
        // =================================================

        /*
         * parentCategoryId là loại hình kinh doanh
         * do Admin quản lý.
         */
        if (
            parentCategoryId !== null &&
            parentCategoryId !== undefined &&
            parentCategoryId !== ""
        ) {
            params.parentCategoryId =
                parentCategoryId;
        }


        // =================================================
        // RATING
        // =================================================

        /*
         * Chỉ gửi minRating khi người dùng
         * thực sự chọn mức đánh giá.
         */
        if (
            minRating !== null &&
            minRating !== undefined &&
            minRating !== ""
        ) {
            params.minRating =
                minRating;
        }


        // =================================================
        // PRICE
        // =================================================

        /*
         * minPrice và maxPrice được backend so sánh
         * với giá thấp nhất của các package đang hoạt động.
         */
        if (
            minPrice !== null &&
            minPrice !== undefined &&
            minPrice !== ""
        ) {
            params.minPrice =
                minPrice;
        }

        if (
            maxPrice !== null &&
            maxPrice !== undefined &&
            maxPrice !== ""
        ) {
            params.maxPrice =
                maxPrice;
        }


        // =================================================
        // LOCATION
        // =================================================

        /*
         * Nếu không chọn tỉnh thì không gửi provinceCode.
         *
         * SERVICE-SERVICE khi không nhận được mã khu vực
         * sẽ không gọi API lọc khu vực của PROVIDER-SERVICE.
         */
        if (
            provinceCode !== null &&
            provinceCode !== undefined &&
            provinceCode !== ""
        ) {
            params.provinceCode =
                provinceCode;
        }

        /*
         * Nếu không chọn xã/phường thì không gửi communeCode.
         */
        if (
            communeCode !== null &&
            communeCode !== undefined &&
            communeCode !== ""
        ) {
            params.communeCode =
                communeCode;
        }


        // =================================================
        // REQUEST
        // =================================================

        const response =
            await apiClient.get(
                ADMIN_SERVICE_SEARCH_ENDPOINT,
                {
                    params,
                    signal,
                }
            );

        return response.data;
    };
