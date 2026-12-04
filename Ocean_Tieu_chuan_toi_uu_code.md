# OCEAN — ĐẶC TẢ THIẾT KẾ VÀ TIÊU CHUẨN TỐI ƯU HỆ THỐNG

**Phiên bản:** 3.0 | **Ngày:** 30/11/2026
**Trạng thái:** Tiêu chuẩn thiết kế đề xuất, chưa xác nhận đã triển khai.
**Phạm vi:** ReactJS, React Native, Spring Boot, OpenFeign, MySQL, Eureka, API Gateway, Nginx, Traefik, WebSocket/STOMP, Kubernetes, NFS/Local Path/MinIO và AI Service hiện có.

## 1. Mục tiêu và nguyên tắc bất biến

Giảm thời gian chờ thực tế, số lần gọi API, truy vấn SQL, tải CPU/RAM, dung lượng truyền và độ trễ giao diện. Ưu tiên giảm công việc dư thừa trước khi tăng tài nguyên. Web và App phải có hành vi tải dữ liệu và điều hướng nhất quán.

### 1.1. Ràng buộc bắt buộc

- **Không thay đổi nghiệp vụ:** giữ nguyên quy tắc xử lý, trạng thái, thời hạn, giá, thanh toán, hoàn tiền, điểm uy tín, kiểm duyệt, quyền truy cập và tính nhất quán dữ liệu.
- **Không thêm biến môi trường**, kể cả biến tùy chọn có default. Không đổi tên, xóa hoặc thay đổi ý nghĩa biến hiện có. Không tự đổi giá trị ENV production. Tham số tối ưu nội bộ chỉ được đặt trong code hoặc cấu hình hiện có nếu tương thích; không tạo cơ chế cấu hình mới để né ràng buộc này.
- **Không tự ý sửa kiến trúc:** giữ ranh giới microservices, REST, OpenFeign, Eureka, Gateway, Kubernetes, các cơ chế giao tiếp và lưu trữ hiện tại. Không thêm Redis, Kafka, RabbitMQ, gRPC, service trung gian hoặc hạ tầng mới. Redis/MinIO đã có chỉ được sử dụng đúng vai trò hiện tại.
- Không đổi schema, bảng, cột, kiểu dữ liệu, quan hệ, khóa, unique constraint, default, nullability, cascade hoặc chiến lược sinh ID. Chỉ mục non-unique chỉ được đề xuất và thực hiện sau phê duyệt riêng; không tự chạy DDL.
- Không đổi hợp đồng API, route, HTTP status hoặc cấu trúc response hiện có. API mới hoặc phiên bản phân trang tương thích phải được phê duyệt trước; không âm thầm phá client cũ.
- Giữ thiết kế UI và luồng thao tác. Chỉ bổ sung trạng thái Skeleton, tải thêm và khôi phục trạng thái theo tiêu chuẩn này; thay đổi UX khác cần phê duyệt.
- **Khi đăng xuất hoặc chuyển tài khoản, xóa toàn bộ cache dữ liệu ứng dụng phía client**, kể cả dữ liệu công khai đang giữ trong cache ứng dụng, không chỉ dữ liệu riêng tư. Hủy request, ngắt socket và ngăn dữ liệu phiên cũ quay lại cache. Không xóa dữ liệu nghiệp vụ server.
- Không tự sửa Deployment, ConfigMap, Secret, PVC, StorageClass, replica, tài nguyên Node hoặc cấu hình MySQL production. Các đề xuất hạ tầng cần duyệt riêng.
- Không thêm dependency nếu chưa kiểm tra tương thích và được duyệt; tận dụng thư viện hiện có. Không thay đổi phiên bản framework chỉ để tối ưu.
- Đọc mã nguồn thực tế, đo trước/sau, kiểm thử hồi quy; không cam kết mức tăng tốc khi chưa có số liệu.

### 1.2. Phạm vi được phép

Refactor nội bộ, tối ưu truy vấn, loại request dư, tối ưu DTO nội bộ, xử lý batch, cache an toàn, vòng đời component, quản lý trạng thái điều hướng và Skeleton. Mọi thay đổi phải giữ các ràng buộc trên. Nếu không thể đạt mục tiêu mà không vi phạm, dừng tại điểm đó, báo bằng chứng và đề xuất riêng.

## 2. Thiết kế tối ưu chung cho Web và Mobile

ReactJS và React Native dùng cùng tiêu chuẩn hành vi, không bắt buộc dùng chung mã nguồn. Tận dụng query client/store hiện có; TanStack Query là lựa chọn nếu đã có hoặc được duyệt bổ sung. Không tạo nhiều cache client độc lập cho từng màn hình.

```mermaid
flowchart LR
    A[Route hoặc Screen] --> B[Navigation State]
    A --> C[Query Cache theo phiên]
    C -->|Có cache hợp lệ| D[Hiển thị ngay]
    C -->|Chưa có dữ liệu| E[Skeleton card]
    E --> F[API hiện có]
    F --> C
    G[WebSocket event] --> C
    H[Logout] --> I[Hủy request và socket]
    I --> J[Xóa toàn bộ cache và trạng thái]
```

### 2.1. Danh mục kỹ thuật FE

| Mã | Kỹ thuật | Tiêu chuẩn áp dụng |
|---|---|---|
| FE01 | Client-side caching | Cache dữ liệu API theo phiên, có giới hạn bộ nhớ và thời gian lưu. |
| FE02 | Navigation state preservation | Giữ dữ liệu, tab, filter, từ khóa, cursor và vị trí cuộn khi rời trang. |
| FE03 | Back navigation cache | Quay lại trang có cache hợp lệ phải hiển thị ngay, không tự gọi lại API. |
| FE04 | Skeleton loading | Card/khối rỗng theo bố cục thật khi chưa có dữ liệu. |
| FE05 | Incremental loading | Tải trang đầu, tải thêm theo nhu cầu; không gọi hết mọi trang. |
| FE06 | List virtualization | Web virtual list; App FlatList/SectionList với danh sách lớn. |
| FE07 | Request deduplication | Chia sẻ GET cùng key đang chạy, ngăn mutation trùng riêng. |
| FE08 | Parallel requests | Gọi đồng thời request độc lập, có giới hạn fan-out. |
| FE09 | Request cancellation | AbortSignal hoặc cơ chế tương thích; bỏ qua response cũ đến sai thứ tự. |
| FE10 | Debounce/throttle | Giảm request tìm kiếm, sự kiện scroll/GPS phù hợp nghiệp vụ. |
| FE11 | Lazy/progressive loading | Tải nội dung chính trước, module và dữ liệu phụ khi cần. |
| FE12 | Selective prefetch | Chỉ tải trước dữ liệu có khả năng sử dụng cao, không prefetch đại trà. |
| FE13 | Background refresh | Giữ giao diện hiện tại khi cần làm mới, không refetch chỉ vì focus/mount. |
| FE14 | Targeted invalidation | Chỉ vô hiệu hóa cache bị ảnh hưởng bởi mutation hoặc event. |
| FE15 | Optimistic UI | Chỉ cho hành động có thể hoàn tác; rollback khi lỗi; không giả xác nhận thanh toán. |
| FE16 | Realtime cache update | Cập nhật bản ghi từ event đủ dữ liệu, chống trùng và đồng bộ khi reconnect. |
| FE17 | Render optimization | State cục bộ, subscription chọn lọc, memo hóa có đo lường; tránh re-render toàn trang. |
| FE18 | Image optimization | Thumbnail, kích thước phù hợp, lazy load ngoài màn hình; giữ chất lượng cần thiết. |
| FE19 | Image caching | Tái sử dụng ảnh theo phiên và phiên bản; xóa cache ảnh do app quản lý khi logout. |
| FE20 | Lifecycle cleanup | Dọn timer/listener/socket/request; không đóng socket dùng chung khi một màn hình unmount. |
| FE21 | Visibility-aware fetching | Dừng polling không cần thiết ở màn hình ẩn; không làm gián đoạn tracking/call cần chạy. |
| FE22 | Bundle optimization | Loại mã/dependency dư; route splitting trên Web, tối ưu startup trên App theo khả năng hiện có. |
| FE23 | Loading state management | Phân biệt tải đầu, tải thêm, refresh, lỗi, rỗng và cache hit. |
| FE24 | Session cache isolation | Cô lập theo phiên/tài khoản; xóa toàn bộ cache ứng dụng khi logout/chuyển phiên. |

### 2.2. Quy tắc điều hướng bắt buộc

Ví dụ: Danh sách dịch vụ → Chi tiết dịch vụ A → Trang nhà cung cấp B → quay lại Chi tiết A → quay lại danh sách.

| Bước | Hành vi yêu cầu |
|---|---|
| Mở danh sách lần đầu | Skeleton các card, gọi trang đầu, lưu dữ liệu. |
| Mở chi tiết A lần đầu | Skeleton chi tiết, chỉ gọi dữ liệu cần thiết. |
| Mở nhà cung cấp B | Giữ cache và snapshot của A; chỉ tải dữ liệu B còn thiếu. |
| Back về A | Không gọi lại API nếu cache hợp lệ; không Skeleton, giữ tab và scroll. |
| Back về danh sách | Giữ các trang đã tải, filter, từ khóa và scroll; không tải lại từ trang 1 nếu snapshot còn hợp lệ. |
| Quay lại sau mutation | Cập nhật đúng bản ghi/cache liên quan; xác minh server nếu dữ liệu chưa đủ. |
| Cache bị evict/hết hạn dữ liệu | Nếu có dữ liệu hiển thị được thì giữ nội dung và refresh có chọn lọc; nếu không còn dữ liệu thì Skeleton và tải mới. |

Áp dụng mọi màn hình: Home/Map, Search, Service Detail, Provider Store, Favorites, Booking, Review, Chat, Notification, Wallet, Profile và các trang quản lý thuộc Ocean. Không ép giữ mọi component mounted; lưu snapshot UI và query cache tách biệt, giới hạn số trang và snapshot để tránh tăng RAM vô hạn.

Web: dùng route/history entry và container scroll thực tế; khôi phục sau khi nội dung đã render. App: dùng navigation state/screen key và offset danh sách; không gọi API vô điều kiện trong focus effect. Với danh sách thay đổi, khôi phục theo ID phần tử neo và offset khi khả thi. Không áp dụng khôi phục scroll sai sang một filter hoặc tài khoản khác.

### 2.3. Thiết kế cache và chính sách làm mới

Query key phải chứa loại tài nguyên, ID, tham số lọc/sort/pagination cần thiết, phạm vi quyền và định danh phiên đối với dữ liệu phụ thuộc người dùng. Không đưa token vào key/log. Ví dụ minh họa: `['service-detail', serviceId]`, `['booking-history', sessionScope, filters]`; query client thuộc phiên hiện tại. Dùng key chuẩn hóa để tránh trùng do thứ tự tham số.

| Dữ liệu | staleTime khởi điểm | gcTime khởi điểm | Quy tắc |
|---|---|---|---|
| Tỉnh/xã | 24 giờ | 24 giờ | Cache tham chiếu, invalidate khi có thay đổi. |
| Danh mục | 5 phút | 30 phút | Back dùng cache còn mới. |
| Chi tiết dịch vụ, provider | 2 phút | 10 phút | Back không gọi lại API khi còn mới; giá được backend xác minh khi đặt. |
| Danh sách/tìm kiếm | 2 phút | 10 phút | Key theo filter; giữ trang và scroll. |
| Favorites/review | 1 phút | 10 phút | Mutation/event cập nhật mục liên quan. |
| Booking history | 30 giây | 10 phút | Cập nhật trạng thái theo cơ chế hiện có. |
| Chat/notification | 15–30 giây | 10–15 phút | Realtime và reconnect recovery, không reload toàn bộ. |
| Booking đang hoạt động/tracking/payment | Theo nghiệp vụ | Giới hạn theo phiên | Không dùng cache làm nguồn quyết định; xác minh trạng thái khi cần. |

Các giá trị là đề xuất khởi điểm trong code/cấu hình hiện có, không thêm ENV, không phải cam kết triển khai. staleTime là thời gian dữ liệu còn mới; gcTime là thời gian giữ query không còn được sử dụng. Nếu dữ liệu đã stale nhưng vẫn hiển thị được, refresh nền có chọn lọc khi phù hợp; không cấm xác minh bắt buộc. Không dùng `Infinity` đại trà. Không bật refetch-on-focus/mount toàn cục một cách máy móc; thiết lập theo chính sách dữ liệu và màn hình. Không tạo thêm polling chỉ vì tối ưu cache.

### 2.4. Skeleton Loading — yêu cầu giao diện

| Trạng thái | Hiển thị |
|---|---|
| Chưa có dữ liệu, tải lần đầu | Skeleton theo card/khối thật, không màn hình trắng. |
| Cache hit khi back | Nội dung thật ngay, không Skeleton/spinner toàn trang. |
| Tải thêm | Giữ card cũ, thêm Skeleton card phía cuối (chat tải cũ ở đầu). |
| Refresh nền | Giữ nguyên dữ liệu hiện tại; chỉ dùng chỉ báo nhỏ nếu cần. |
| Đổi filter chưa có cache | Skeleton vùng kết quả, giữ header và bộ lọc. |
| Lỗi có cache | Giữ dữ liệu nếu an toàn, báo lỗi và cho thử lại. |
| Lỗi không cache | Error state và nút thử lại, không Skeleton vô hạn. |
| Kết quả rỗng | Empty state đúng nghiệp vụ, không Skeleton. |

Skeleton phải có tỷ lệ ảnh, chiều cao, khoảng cách và vị trí text giống card thật; hỗ trợ theme và kích thước màn hình. Dùng khối xám/neutral, hiệu ứng nhẹ hoặc tĩnh khi giảm chuyển động; không render nội dung giả như dữ liệu thật. Số card Skeleton tương ứng vùng nhìn thấy, không tạo hàng trăm phần tử. Xây dựng primitives dùng lại cho card dịch vụ, provider, booking, chat, review, thông báo và khối chi tiết; giữ layout hiện có, không thiết kế lại toàn trang. Không cố tình kéo dài loading để hiện hiệu ứng.

### 2.5. Đăng xuất — xóa toàn bộ cache bắt buộc

```mermaid
flowchart TD
    A[Logout hoặc chuyển tài khoản] --> B[Đóng phiên / tăng session generation]
    B --> C[Ngừng query mới, hủy request và mutation đang chờ có thể hủy]
    C --> D[Ngắt WebSocket, timer, subscription và reconnect]
    D --> E[Xóa query/mutation cache và state ứng dụng]
    E --> F[Xóa cache persist, ảnh/file tạm do app quản lý và thông tin phiên]
    F --> G[Reset navigation về đăng nhập]
    G --> H[Phiên mới dùng cache mới]
```

- Giữ nguyên API logout và cơ chế xác thực đang có; thực hiện cleanup cục bộ kể cả khi logout API lỗi. Không giả định có thể hủy giao dịch server đã bắt đầu.
- Xóa toàn bộ query cache, mutation cache, store/context dữ liệu, snapshot điều hướng, filter, scroll, danh sách phân trang, cache công khai và riêng tư trong ứng dụng. Với TanStack Query, hủy query rồi `queryClient.clear()` hoặc hủy bỏ toàn bộ query client của phiên cũ.
- Nếu có cache persist, AsyncStorage/localStorage/IndexedDB/Cache Storage/service worker cache do Ocean quản lý: xóa đúng các vùng cache ứng dụng, dừng persister trước khi xóa để tránh ghi lại. Xóa token/session theo cơ chế xác thực hiện có. Không xóa tùy tiện dữ liệu ứng dụng khác, file người dùng hoặc thiết lập không phải cache.
- Xóa cache ảnh/file tạm do app quản lý nếu có API hỗ trợ; không cam kết xóa toàn bộ HTTP cache của trình duyệt/hệ điều hành. Dữ liệu riêng tư không được cache công khai, cấu hình HTTP phù hợp ngay từ nguồn. Asset tĩnh của bản build không chứa dữ liệu phiên có thể do trình duyệt quản lý độc lập.
- Dùng session generation/guard hoặc query client riêng theo phiên để response/mutation callback/socket event đến muộn không tái tạo cache sau logout. Không tự động replay mutation của phiên cũ.
- Reset navigation stack để nút Back không mở trang riêng tư của tài khoản trước. Phiên mới phải tải lại dữ liệu từ đầu theo chính sách Skeleton.
- Không flush cache toàn bộ backend hoặc xóa dữ liệu MySQL khi người dùng logout. Cache server phải cô lập quyền và không thay thế kiểm tra xác thực.

### 2.6. Phân trang bắt buộc

| Danh sách | Page size khởi điểm |
|---|---:|
| Dịch vụ, tìm kiếm, provider | 20 |
| Booking history | 10–20 |
| Phòng chat | 20 |
| Tin nhắn | 15 |
| Review | 10 |
| Notification | 20 |
| Quản trị | 20–50 |

Chỉ tải trang đầu; tải thêm theo scroll hoặc nút theo UI hiện có. Guard `hasNextPage/isFetchingNextPage`, dedup theo ID, reset cursor khi đổi filter, giới hạn page giữ trong RAM. Chat tải tin mới nhất trước, cuộn lên tải cũ và giữ điểm neo. Lọc/sort tại server nếu API hỗ trợ; nếu API chưa phân trang phải đề xuất phương án tương thích, không tự thay đổi hợp đồng. Dữ liệu tham chiếu nhỏ, hữu hạn có thể tải toàn bộ nếu hợp lý.

## 3. Tối ưu Backend Spring Boot / OpenFeign

| Mã | Kỹ thuật | Quy tắc |
|---|---|---|
| BE01 | Parallel processing | Chỉ song song hóa lời gọi độc lập, executor giới hạn; không chia sẻ EntityManager/transaction giữa thread; truyền auth context an toàn. |
| BE02 | In-memory cache | Caffeine nếu có/được duyệt, cache DTO ít đổi, TTL và maximumSize, chống stampede; không cache quyết định nghiệp vụ. |
| BE03 | Batch API | Gom ID, loại trùng, giới hạn lô; tận dụng batch API có sẵn; API mới cần duyệt. |
| BE04 | HTTP connection reuse | Kiểm tra Feign pool và keep-alive hiện có; tinh chỉnh có đo lường, không thêm ENV. |
| BE05 | Partial data loading | Chỉ lấy/enrich bản ghi của trang hiện tại. |
| BE06 | Lazy enrichment | Tránh gọi service phụ khi response không cần dữ liệu đó. |
| BE07 | Payload optimization | Loại dữ liệu trung gian dư; không xóa trường response đã cam kết. |
| BE08 | Async processing | Tận dụng Outbox hiện có cho tác vụ cần bền vững; không chuyển nghiệp vụ bắt buộc đồng bộ thành fire-and-forget. |
| BE09 | Early return | Kiểm tra điều kiện rẻ trước truy vấn/Feign; giữ thứ tự xác thực và mã lỗi. |
| BE10 | Request coalescing | Gộp request đọc cùng key/phạm vi quyền khi phù hợp; không gộp mutation. |
| BE11 | Idempotency | Dùng khóa và cơ chế hiện có; không thêm unique constraint; không nuốt lỗi. |
| BE12 | Executor optimization | Giới hạn thread, queue và concurrency theo ngân sách DB/HTTP; không tạo thread mỗi request. |
| BE13 | Timeout/resilience | Kiểm tra connect/read timeout hiện có, retry chọn lọc; circuit breaker chỉ nếu tương thích và không đổi hành vi lỗi. |
| BE14 | Scheduled task optimization | Giảm xử lý dư và scan không giới hạn; giữ nguyên deadline, reminder và SLA nghiệp vụ. |
| BE15 | Outbox optimization | Claim an toàn, batch giới hạn, dedup/retry theo cơ chế hiện có; kiểm tra nhiều replica, không đổi schema. |
| BE16 | Logging optimization | Giảm SQL/debug/log lặp; giữ audit nghiệp vụ, không log token/PII. |
| BE17 | Algorithm optimization | Loại vòng lặp dư, dùng map/set khi giữ semantics và thứ tự cần thiết. |
| BE18 | Conditional HTTP | ETag/304 nếu client và hợp đồng hiện có hỗ trợ; không cache riêng tư sai phạm vi. |
| BE19 | External API optimization | Tái sử dụng kết quả hợp lệ, timeout/rate limit theo Goong/OSRM hiện có; không làm sai GPS/địa chỉ. |
| BE20 | Read-only processing | Transaction readOnly, projection và giảm allocation/serialization dư; không áp dụng cho thao tác ghi. |

Cache Caffeine riêng từng Pod, không giả định invalidation đồng bộ. Tổng độ cũ giữa cache server và client phải được tính đến. Dữ liệu giá, quyền, tài khoản, booking, thanh toán phải được xác minh authoritative trước thao tác nghiệp vụ. Không thêm Redis hoặc cơ chế đồng bộ mới.

## 4. Tối ưu Database MySQL

| Mã | Kỹ thuật | Quy tắc |
|---|---|---|
| DB01 | Index analysis | SHOW INDEX, độ chọn lọc, index dư; chỉ đề xuất non-unique index, chờ duyệt. |
| DB02 | Composite/covering index | Thiết kế theo WHERE/JOIN/ORDER BY và chi phí ghi; không tự DDL. |
| DB03 | SQL/JPQL optimization | WHERE tại DB, tránh cast/hàm trên cột lọc khi tương đương; giữ NULL/collation. |
| DB04 | Execution plan | EXPLAIN; EXPLAIN ANALYZE thực thi truy vấn, chỉ SELECT an toàn trên test hoặc được duyệt. |
| DB05 | N+1 elimination | Fetch join/EntityGraph/batch; tránh fetch join collection kèm pagination trong RAM. |
| DB06 | DTO projection | Chỉ lấy cột cần thiết, giữ response API. |
| DB07 | Pagination | Page/Slice/LIMIT ở DB, sort ổn định với khóa phân biệt duy nhất. |
| DB08 | Keyset pagination | Dùng khóa/cột hiện có khi tương thích API và index; kiểm tra trùng/sót. |
| DB09 | Batch query | IN theo lô, JOIN/GROUP BY hợp lý; không truy vấn xuyên schema phá ranh giới service. |
| DB10 | Batch insert | Kiểm tra ID generation, flush/clear và callback; không đổi chiến lược ID. |
| DB11 | Bulk update | Bảo toàn audit/version/callback và kiểm tra số dòng; không bỏ quyền. |
| DB12 | Transaction optimization | Giữ transaction ngắn; tránh HTTP trong transaction nếu an toàn, không phá atomicity. |
| DB13 | Lock optimization | Phân tích lock wait/deadlock; thứ tự khóa ổn định; không bỏ khóa cần thiết. |
| DB14 | Connection pool | Đo Hikari active/pending/wait; tính tổng theo service/replica, không tăng pool tùy tiện. |
| DB15 | Atomic upsert | Dựa khóa có sẵn, đúng semantics, kiểm thử concurrency. |
| DB16 | Slow query monitoring | Performance Schema/slow query log có kiểm soát quyền, overhead và dung lượng. |
| DB17 | Buffer pool review | Đánh giá cache/I/O/RAM cgroup; chỉnh production chỉ sau duyệt. |
| DB18 | COUNT/EXISTS | Slice hoặc EXISTS khi không cần tổng chính xác; giữ DISTINCT/NULL/quyền. |
| DB19 | Aggregate optimization | COUNT/SUM/GROUP BY tại DB khi tương đương nghiệp vụ. |
| DB20 | Redundant query elimination | Tránh lặp query giống nhau trong cùng nghiệp vụ. |
| DB21 | Sorting/large fields | Giảm sort/temp table và TEXT/JSON/BLOB không cần thiết. |
| DB22 | Spatial query optimization | Tối ưu tọa độ/khoảng cách/khu vực, giữ SRID và semantics hiện có. |

Không thay đổi isolation, durability, foreign_key_checks hoặc bảo vệ dữ liệu để tăng tốc. Không tự sửa MySQL production, Hibernate ddl-auto hay thực thi DML/DDL thử nghiệm. Index non-unique phải có schema thực tế, EXPLAIN, chi phí ghi, kế hoạch rollback và phê duyệt. Không giả định tên bảng/cột.

## 5. API Gateway và mạng

| Mã | Kỹ thuật | Quy tắc |
|---|---|---|
| NET01 | Reactive I/O | Không blocking trong WebFlux event loop; giữ route/auth hiện có. |
| NET02 | Connection reuse | Đo Reactor Netty/Nginx pool và keep-alive. |
| NET03 | Compression | Nén văn bản phù hợp tại một tầng, không nén lại ảnh đã nén; cần kiểm tra CPU. |
| NET04 | Static cache | Cache asset có hash; không cache chung response cá nhân. |
| NET05 | Proxy/timeout | Kiểm tra Nginx/Traefik theo REST, upload, AI và WebSocket; không tự đổi timeout production. |
| NET06 | Gateway filter/CORS | Loại xử lý lặp; giữ JWT, quyền và origin policy. |
| NET07 | Eureka/DNS | Đo discovery/DNS, kiểm tra instance ID khi scale; không đổi kiến trúc. |
| NET08 | Network monitoring | Đo RTT, packet loss, TCP reset, latency từng hop trước khi kết luận code chậm. |

Không thêm rate limiter, retry toàn cục hoặc cache response nghiệp vụ nếu làm thay đổi hành vi client. Các đề xuất thay đổi hạ tầng chỉ báo cáo chờ duyệt.

## 6. WebSocket và realtime

| Mã | Kỹ thuật | Quy tắc |
|---|---|---|
| WS01 | Connection reuse | Một kết nối dùng chung phù hợp theo service/phiên; không gộp các service khác nhau tùy tiện. |
| WS02 | Subscription dedup | Không subscribe trùng, dọn subscription khi hết nhu cầu. |
| WS03 | Event dedup/order | Chống trùng, không ghi đè dữ liệu mới bằng response/event cũ. |
| WS04 | Delta cache update | Event đủ dữ liệu thì update cache, không GET toàn bộ danh sách. |
| WS05 | Targeted broadcast | Giữ đúng người nhận và phân quyền. |
| WS06 | Event batching | Chỉ gom event không làm đổi thứ tự hoặc độ trễ nghiệp vụ bắt buộc. |
| WS07 | Heartbeat/reconnect | Backoff có jitter, không reconnect sau logout; giữ yêu cầu signaling/call. |
| WS08 | Reconnect recovery | Đồng bộ dữ liệu bỏ lỡ qua API/cơ chế hiện có; chỉ reload phần cần. |
| WS09 | GPS throttling | Chỉ giảm cập nhật dư nếu không ảnh hưởng arrival, nearby, tracking và bằng chứng. |
| WS10 | Lifecycle cleanup | Dọn session, timer, queue có giới hạn; bảo vệ phiên mới khỏi event cũ. |

Không tự chuyển STOMP broker, thay transport hay thêm hạ tầng realtime. Không bỏ qua event thanh toán, booking, call hoặc thông báo bắt buộc.

## 7. Kubernetes và tài nguyên — đánh giá, không tự triển khai

| Mã | Kỹ thuật | Yêu cầu |
|---|---|---|
| K8S01 | Right-sizing | Đo CPU/RAM theo Pod, đề xuất requests/limits dựa tải thật. |
| K8S02 | CPU throttling | Kiểm tra throttling thay vì chỉ nhìn CPU Node. |
| K8S03 | Memory pressure | Kiểm tra OOMKilled, restart, memory working set; không tạo nhóm JVM riêng. |
| K8S04 | Replica readiness | Kiểm tra scheduler/outbox/socket/cache/Eureka trước khi đề xuất scale. |
| K8S05 | Node balancing | Đánh giá CPU/RAM/disk và ràng buộc PV trước khi đề xuất phân bố. |
| K8S06 | Probe/rollout review | Kiểm tra startup/readiness/liveness và rollout, không tự sửa Deployment. |
| K8S07 | Graceful shutdown | Kiểm tra request đang chạy, outbox và socket khi dừng Pod. |
| K8S08 | Image/disk optimization | Kiểm tra image layer, log và file tạm; không xóa dữ liệu/image đang dùng. |

Không tự bật HPA, đổi replica, chuyển Node, đổi StorageClass, tăng RAM hoặc thêm ENV. Báo cáo riêng thay đổi cần phê duyệt. NFS hiện tại là lưu trữ chia sẻ chứ không đảm bảo HA hay nhanh hơn local-path.

## 8. Lưu trữ, hình ảnh và AI hiện có

| Mã | Kỹ thuật | Yêu cầu |
|---|---|---|
| ST01 | Storage review | Đánh giá Local Path/NFS/MinIO theo workload hiện tại; không tự migrate PVC hoặc đổi backend lưu trữ. |
| ST02 | Streaming I/O | Đọc/ghi theo luồng khi tương thích, không nạp file lớn toàn bộ vào RAM. |
| ST03 | Image optimization | Thumbnail/nén ảnh nếu có cơ chế phù hợp; giữ ảnh bằng chứng và chất lượng nghiệp vụ. |
| ST04 | File transfer/cache | Tránh tải lại file không cần, giữ quyền truy cập; không tự đổi URL hoặc cơ chế upload. |
| ST05 | Temporary file cleanup | Chỉ dọn file tạm được xác nhận, không tự xóa file nghiệp vụ/orphan chưa kiểm chứng. |
| ST06 | Storage monitoring | Đo dung lượng, I/O, lỗi NFS, latency; không áp quota giả theo dung lượng PVC. |
| AI01 | Model reuse | Nạp model một lần mỗi process khi tương thích. |
| AI02 | Warm-up | Chỉ áp dụng khi không làm đổi readiness hoặc kết quả kiểm duyệt. |
| AI03 | Inference cache review | Chỉ cache kết quả xác định, key gồm đầu vào và model version, bảo toàn quyền và dữ liệu nhạy cảm. |
| AI04 | Input processing | Loại xử lý lặp, không đổi preprocessing ảnh hưởng độ chính xác. |
| AI05 | Concurrency/worker review | Đo RAM, CPU và queue; không tự tăng worker hoặc thêm ENV. |
| AI06 | Async I/O | Tối ưu chờ I/O, không chặn event loop bằng inference CPU-bound. |

Không thay model, ngưỡng kiểm duyệt, chất lượng dự đoán, contract hoặc kiến trúc AI Service. Không triển khai MinIO presigned URL mới hoặc NFS migration nếu chưa được duyệt.

## 9. Quy trình thực hiện và kiểm thử

1. Đọc code thực tế: Controller → Service → Client → Repository → DTO, schema/index; Frontend API → query/store → component → navigation → socket. Kiểm tra dependency và cấu hình hiện có.
2. Đo baseline cùng dữ liệu và tải: p50/p95/p99, TTFB/total, HTTP/Feign/SQL count, payload, lỗi, CPU/RAM, rows examined, lock/pool wait, I/O, network. Đo cache lạnh/nóng riêng.
3. Chỉ ra điểm nghẽn có bằng chứng; phân biệt quan sát và giả thuyết. Ưu tiên giảm bản ghi, request và query trước cache/song song hóa.
4. Sửa phạm vi nhỏ; kiểm tra diff không thêm ENV, không đổi nghiệp vụ/kiến trúc/schema/API. Nếu vượt ràng buộc, dừng và báo đề xuất riêng.
5. Kiểm thử chức năng, phân quyền, concurrency, retry, reconnect, pagination, logout và navigation trên Web lẫn App.
6. Đo lại cùng điều kiện; kiểm thử tải thông thường, tải đột biến, tải kéo dài trên môi trường được phép. Không stress test production tùy tiện. Dùng công cụ hiện có (DevTools, React Profiler, Actuator/Micrometer, Performance Schema); k6/JMeter chỉ khi có môi trường và công cụ được duyệt.
7. Chỉ nghiệm thu khi có bằng chứng giảm công việc dư hoặc cải thiện latency mà không làm tăng lỗi hay hồi quy; nếu không đạt, rollback thay đổi tương ứng.

### 9.1. Ma trận nghiệm thu bắt buộc Web/App

| ID | Kịch bản | Kết quả đạt |
|---|---|---|
| AC01 | Mở trang chưa có cache | Skeleton đúng bố cục; chỉ request cần thiết, không request trùng. |
| AC02 | Chi tiết dịch vụ → provider → Back trong thời gian cache còn hợp lệ | Không phát sinh GET lại cho chi tiết cũ; không Skeleton; giữ tab/scroll. |
| AC03 | Danh sách đã tải nhiều trang → chi tiết → Back | Giữ trang, filter, từ khóa và vị trí cuộn; không gọi lại toàn bộ trang. |
| AC04 | Cache stale hoặc bị evict | Refresh đúng chính sách; không trắng màn hình nếu còn dữ liệu hợp lệ để hiển thị. |
| AC05 | Tải thêm nhanh nhiều lần | Không request trùng cursor, không card trùng; Skeleton chỉ tại vùng tải thêm. |
| AC06 | Đổi filter liên tục | Hủy/bỏ qua response cũ, không ghi sai kết quả. |
| AC07 | Mutation thành công/thất bại | Cập nhật đúng cache hoặc rollback; nghiệp vụ và quyền không đổi. |
| AC08 | WebSocket event đủ dữ liệu | Cập nhật đúng bản ghi, không tải lại toàn bộ danh sách. |
| AC09 | Mất mạng/reconnect | Đồng bộ phần bỏ lỡ, không reconnect vô hạn tốc độ cao. |
| AC10 | Logout khi request đang chạy | Toàn bộ cache ứng dụng rỗng; response muộn không ghi lại; socket ngắt. |
| AC11 | Login tài khoản khác / Back sau logout | Không thấy dữ liệu phiên trước; cache mới, navigation reset. |
| AC12 | API lỗi / danh sách rỗng | Error hoặc Empty state đúng, không Skeleton vô hạn. |
| AC13 | Booking/payment/tracking đang hoạt động | Giữ xác minh server và toàn bộ quy tắc nghiệp vụ hiện tại. |
| AC14 | Kiểm tra diff triển khai | Không thêm ENV, không tự đổi schema/kiến trúc/API/hạ tầng. |

Mục tiêu tham khảo API đọc đơn giản: p95 dưới 500 ms trong LAN ổn định, tải vừa phải; API phức tạp có ngân sách riêng. Đây không phải SLA đã xác nhận. Với AC02, tiêu chí là 0 GET lặp không cần thiết trong điều kiện cache còn mới và không có invalidation/bắt buộc xác minh.

## 10. Thứ tự áp dụng Ocean

| Ưu tiên | Phạm vi | Trọng tâm |
|---|---|---|
| 1 | Baseline, mạng, Gateway | Phân biệt chậm do mạng, DB, Feign, frontend; không sửa hạ tầng tự động. |
| 2 | Frontend Core Web/App | Query cache, navigation snapshot, logout cleanup, Skeleton primitives và request lifecycle. |
| 3 | Chat + Notification | Pagination, dedup, SQL/Feign, socket cache update và reconnect. |
| 4 | Auth/Provider/Service/Area | Cache tham chiếu, batch, projection; kiểm tra Service Detail ↔ Provider Store. |
| 5 | Booking | Critical path, transaction/lock, outbox, history; giữ toàn bộ nghiệp vụ và deadline. |
| 6 | Search/Recommendation/Map | Partial loading, tọa độ, lời gọi ngoài, debounce/GPS an toàn. |
| 7 | AI và lưu trữ | Đo inference, file I/O, ảnh; không đổi model hoặc storage architecture. |
| 8 | Benchmark toàn hệ thống | So sánh trước/sau Web/App/Backend/DB và tài nguyên Kubernetes. |

## 11. Mẫu báo cáo cho mỗi lần tối ưu

- Service/màn hình/file và mã kỹ thuật áp dụng:
- Hiện trạng, điểm nghẽn và bằng chứng:
- Thay đổi cụ thể trong code/truy vấn/cấu hình hiện có:
- Kiểm tra bất biến: nghiệp vụ, API, phân quyền, schema, ENV, kiến trúc, UI:
- Chỉ số trước/sau và điều kiện benchmark:
- Kết quả AC liên quan và kiểm thử hồi quy:
- Rủi ro, giới hạn, đề xuất cần duyệt riêng và rollback:
- Trạng thái: Chưa kiểm tra / Đề xuất / Đã sửa / Đã kiểm thử / Đã xác nhận hiệu quả.

## 12. Chỉ dẫn bắt buộc dành cho người hoặc AI chỉnh sửa code

Đọc tài liệu này trước khi sửa bất kỳ chức năng Ocean nào. Chỉ áp dụng kỹ thuật phù hợp với điểm nghẽn thực tế; không áp dụng toàn bộ danh mục máy móc. Không thay đổi nghiệp vụ, không thêm biến môi trường, không tự ý thay đổi kiến trúc, database, API hay hạ tầng. Với Web và App, bắt buộc giữ cache và trạng thái khi điều hướng, không gọi API lặp khi Back nếu cache còn hợp lệ, dùng Skeleton card khi chưa có dữ liệu và xóa toàn bộ cache ứng dụng khi đăng xuất. Giữ code dễ đọc, không nén JSX/Java thành một dòng. Mọi thay đổi vượt phạm vi phải được báo cáo và phê duyệt trước. Không tuyên bố đã tối ưu thành công nếu chưa có kiểm thử và đo lường.

---

**Cơ sở thiết kế:** Tài liệu OCEAN — TIÊU CHUẨN TỐI ƯU MÃ NGUỒN v2.0 (24/11/2026) và các yêu cầu bổ sung của người dùng. Phiên bản này gộp Web/App, bỏ nhóm JVM riêng, hợp nhất các kỹ thuật trùng lặp, bổ sung tiêu chuẩn điều hướng, Skeleton và cleanup toàn phiên. Các thông số cache/page size là đề xuất kiểm chứng, không phải cấu hình production đã xác nhận.
