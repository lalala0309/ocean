# OCEAN — TIÊU CHUẨN TỐI ƯU MÃ NGUỒN

**Phiên bản:** 1.0 — 24/11/2026  
**Phạm vi:** Backend Spring Boot, OpenFeign, MySQL; Frontend React; API Gateway, Eureka, Nginx.  
**Mục tiêu:** Giảm thời gian phản hồi thực tế, số lượng request, truy vấn SQL, tài nguyên tiêu thụ và thời gian chờ của người dùng.

## 1. Nguyên tắc bắt buộc khi sửa code

- Giữ nguyên kiến trúc microservices, REST API, Eureka, OpenFeign và Kubernetes hiện tại.
- Không thay đổi cấu trúc database trong phạm vi tối ưu này: không thêm bảng, cột hoặc index mới nếu chưa được thống nhất riêng.
- Không triển khai thêm Redis, Kafka, RabbitMQ, gRPC hoặc service trung gian.
- Giữ nguyên nghiệp vụ, giao diện, phân quyền và tính nhất quán dữ liệu. Giữ tương thích API hiện có; nếu cần API mới hoặc thay đổi hợp đồng thì phải xác định rõ các client bị ảnh hưởng.
- Cho phép sửa code, truy vấn SQL/JPQL, dependency và cấu hình; không áp dụng kỹ thuật máy móc.
- Đo trước và sau khi sửa; không dùng cache hoặc timeout để che giấu điểm nghẽn.
- Kiểm tra mã nguồn thực tế trước khi chỉnh sửa. Các kỹ thuật dưới đây là tiêu chuẩn đề xuất, không phải xác nhận đã triển khai.

## 2. Backend — Bộ kỹ thuật tối ưu

| Mã | Kỹ thuật | Công nghệ / cách thực hiện | Quy tắc áp dụng |
|---|---|---|---|
| BE01 | Parallel Processing | CompletableFuture, Executor giới hạn | Gọi Feign song song khi độc lập; không chia sẻ EntityManager/transaction giữa thread; truyền ngữ cảnh xác thực nếu cần. |
| BE02 | In-memory Cache | Spring Cache + Caffeine | Cache DTO ít thay đổi; TTL, maximumSize, invalidation; chống cache stampede khi cần. |
| BE03 | Batch API | REST, OpenFeign, truy vấn IN theo lô | Gom ID, loại ID trùng, giới hạn kích thước lô; tránh N+1 HTTP request. |
| BE04 | HTTP Connection Pooling | OpenFeign + Apache HttpClient 5 nếu tương thích | Tái sử dụng kết nối; kiểm tra pool hiện có trước khi chỉnh. |
| BE05 | HTTP Keep-Alive | HTTP Client | Giữ kết nối phù hợp với timeout phía server. |
| BE06 | Query Optimization | SQL, JPQL, Spring Data JPA | Chỉ truy vấn dữ liệu cần thiết, kiểm tra EXPLAIN và số lượng truy vấn. |
| BE07 | Loại bỏ N+1 Query | Fetch Join, EntityGraph, batch fetching | Không fetch join collection trực tiếp với pagination nếu dẫn đến phân trang trong RAM; dùng truy vấn hai bước khi cần. |
| BE08 | DTO Projection | Interface/constructor projection | Chỉ lấy trường cần hiển thị; không trả entity dư thừa. |
| BE09 | Batch Insert / Bulk Update | Hibernate/JDBC/SQL | Gom thao tác ghi; kiểm tra persistence context, transaction và hành vi nghiệp vụ. |
| BE10 | Transaction Optimization | Spring Transaction | Transaction ngắn; tránh giữ kết nối/khóa DB khi chờ HTTP nếu có thể mà vẫn đảm bảo nhất quán. |
| BE11 | Database Connection Pool | HikariCP | Đo pool wait, active, pending; không tăng pool tùy tiện trên MySQL dùng chung. |
| BE12 | Pagination / Partial Loading | Pageable, Slice, Page, cursor | Phân trang tại database, không lấy toàn bộ rồi cắt trong Java. |
| BE13 | Idempotency / Atomic Upsert | Khóa unique hiện có, MySQL upsert | Gọi lặp không tạo dữ liệu trùng; giữ nguyên khóa chính; không bỏ qua lỗi dữ liệu khác. |
| BE14 | Async Processing | Executor giới hạn, Outbox hiện có | Tách tác vụ phụ khỏi critical path; dùng Outbox cho tác vụ cần đảm bảo không mất. |
| BE15 | Timeout / Resilience | Feign timeout, Circuit Breaker/Bulkhead nếu cần | Giới hạn thời gian chờ lỗi, retry có chọn lọc; không retry ghi dữ liệu tùy tiện. |
| BE16 | Performance Monitoring | Actuator, Micrometer, tracing | Đo latency, lỗi, Feign, SQL, pool, CPU và RAM; không log token/nội dung nhạy cảm. |

## 3. Frontend — Bộ kỹ thuật tối ưu

| Mã | Kỹ thuật | Công nghệ / cách thực hiện | Quy tắc áp dụng |
|---|---|---|---|
| FE01 | Client-side Caching | TanStack Query | Cache server state trong RAM; query key gồm tài khoản và tham số cần thiết. |
| FE02 | Request Deduplication | TanStack Query, in-flight guard | Chia sẻ GET cùng query key; ngăn mutation trùng riêng biệt. |
| FE03 | Parallel Requests | Promise.all, query độc lập, useQueries | Chạy đồng thời khi không phụ thuộc dữ liệu; giới hạn fan-out. |
| FE04 | Background Refetch | TanStack Query | Hiển thị cache trước, cập nhật nền khi phù hợp; tránh polling/refetch quá mức. |
| FE05 | Cache Invalidation | invalidateQueries, setQueryData | Chỉ cập nhật hoặc làm mới query liên quan sau mutation/sự kiện. |
| FE06 | Prefetching | TanStack Query | Tải trước có chọn lọc, không tải trước toàn bộ danh sách. |
| FE07 | Optimistic UI | Mutation, React State | Hiển thị trạng thái chờ; rollback hoặc báo lỗi khi server từ chối. |
| FE08 | Realtime Cache Update | WebSocket/STOMP | Cập nhật dữ liệu theo event, chống trùng, đồng bộ khi reconnect; tránh ghi đè dữ liệu mới bằng response cũ. |
| FE09 | Request Cancellation | AbortSignal/AbortController | Truyền signal vào Axios/fetch; hủy request cũ không còn cần. |
| FE10 | Debounce | Hook | Tìm kiếm khoảng 300–500 ms làm giá trị khởi điểm. |
| FE11 | Throttle | Hook | Giới hạn sự kiện tần suất cao khi phù hợp. |
| FE12 | Lazy Loading | React.lazy, Suspense | Chỉ tải module khi cần. |
| FE13 | Code Splitting | Vite, dynamic import | Chia bundle theo route/chức năng. |
| FE14 | Render Optimization | React.memo, useMemo, useCallback | Chỉ dùng khi có lợi ích đo được; tránh render toàn trang do context thay đổi. |
| FE15 | Progressive Loading | Query độc lập | Hiển thị nội dung chính trước, dữ liệu phụ sau. |
| FE16 | Image Optimization | loading=lazy, thumbnail, WebP nếu có | Không tải ảnh gốc cho danh sách khi không cần; ưu tiên ảnh chính trên màn hình đầu. |
| FE17 | Static Resource Caching | HTTP Cache-Control, ETag | Cache asset có hash; không cache công khai dữ liệu riêng tư. |
| FE18 | List Virtualization | TanStack Virtual hoặc tương đương | Chỉ render phần nhìn thấy với danh sách lớn; không thay thế phân trang backend. |
| FE19 | Incremental List Loading | useInfiniteQuery, pagination, Load More | Chỉ tải trang đầu và tải thêm theo nhu cầu; không tự động gọi hết các trang. |

## 4. Bắt buộc: Không tải toàn bộ danh sách (Partial Data Loading)

### 4.1. Backend

- Mọi danh sách có khả năng tăng lớn phải có giới hạn số bản ghi, lọc và sắp xếp tại database.
- Dùng Pageable/Page khi cần tổng số trang; Slice khi chỉ cần biết còn dữ liệu; cursor/keyset pagination khi danh sách lớn hoặc cập nhật liên tục, nếu schema/index hiện tại phù hợp.
- Thứ tự phải ổn định, có khóa phân biệt duy nhất (ví dụ createdAt + id). Kiểm tra index hiện có; nếu thiếu thì báo cáo, không tự đổi schema.
- Không dùng findAll() rồi filter, sort, subList hoặc phân trang trong RAM cho danh sách nghiệp vụ lớn.
- Chỉ enrich/Batch Feign các bản ghi thuộc trang hiện tại. DTO danh sách chỉ chứa trường cần thiết; chi tiết tải riêng khi mở.
- Giới hạn page size tại server, kiểm tra tham số và phân quyền trước khi lấy dữ liệu. Nếu API cũ trả toàn bộ danh sách thì bổ sung phương án phân trang tương thích, không âm thầm phá client cũ.

### 4.2. Frontend

- Khi mở trang chỉ tải trang đầu. Sử dụng nút Tải thêm, phân trang hoặc infinite scroll tùy giao diện hiện có.
- Không gọi vòng lặp lấy hết mọi trang; không tải tất cả rồi lọc/phân trang trên client đối với dữ liệu lớn.
- Tìm kiếm và bộ lọc gửi tham số lên server; reset trang/cursor khi đổi bộ lọc; hủy request cũ, chống response đến sai thứ tự.
- Chống gọi trùng tải thêm bằng isFetchingNextPage/hasNextPage hoặc guard tương đương; ghép dữ liệu theo ID để chống trùng.
- Với chat, tải tin nhắn mới nhất trước; khi cuộn lên mới tải tin nhắn cũ; giữ vị trí cuộn. WebSocket thêm tin nhắn mới, không tải lại toàn bộ lịch sử.
- Giới hạn số trang giữ trong RAM khi cần; không để infinite scroll tích lũy vô hạn. Virtualization chỉ giảm DOM, không giảm lượng dữ liệu tải nếu backend vẫn trả hết.
- Dữ liệu nhỏ, có kích thước hữu hạn như một số danh mục tham chiếu có thể tải toàn bộ nếu đo thấy hợp lý.

### 4.3. Kích thước trang khởi điểm (điều chỉnh theo đo lường)

| Chức năng | Số bản ghi/lần | Cơ chế |
|---|---:|---|
| Danh sách phòng chat | 20 | Tải thêm / cursor hoặc page |
| Lịch sử tin nhắn | 15 | Cursor, cuộn lên |
| Danh sách dịch vụ / tìm kiếm | 20 | Page hoặc infinite scroll |
| Danh sách nhà cung cấp | 20 | Page hoặc tải thêm |
| Lịch sử booking | 10–20 | Page hoặc tải thêm |
| Đánh giá | 10 | Tải thêm |
| Thông báo | 20 | Infinite scroll / tải thêm |
| Danh sách quản trị | 20–50 | Page, filter server-side |

Ví dụ: danh sách 1.000 bản ghi chỉ tải 20 bản ghi ban đầu thay vì tải 1.000. Đây là ví dụ về lượng bản ghi truyền, không phải cam kết nhanh hơn 50 lần. Các kích thước trang là đề xuất, không phải cấu hình đã xác nhận trong Ocean.

## 5. Cache hai tầng — Chính sách dữ liệu

Frontend TanStack Query → API Gateway → Backend Caffeine → MySQL / Feign.

| Dữ liệu | Frontend staleTime khởi điểm | Backend TTL khởi điểm |
|---|---|---|
| Tỉnh, xã | 24 giờ | 24 giờ |
| Danh mục dịch vụ | 5–15 phút | 5–15 phút |
| Hồ sơ công khai, tên/avatar | 1–5 phút | 2–5 phút |
| Chi tiết dịch vụ | 30–60 giây | 1–2 phút |
| Phòng chat, thông báo | 15–30 giây + realtime | Chỉ cache dữ liệu tham chiếu phù hợp |
| Booking đang hoạt động, thanh toán | Đồng bộ server/realtime | Không cache để quyết định nghiệp vụ |

- staleTime khác thời gian giữ cache (gcTime). Cache frontend có thể hiển thị dữ liệu cũ khi refetch, phải thể hiện trạng thái phù hợp.
- Caffeine là cache riêng từng Pod; không giả định xóa cache ở Pod này sẽ xóa ở Pod khác. Nếu không đảm bảo invalidation liên instance/service, dùng TTL ngắn hoặc không cache dữ liệu đó.
- Tổng độ cũ có thể cộng dồn giữa hai tầng. Chọn TTL dựa trên mức chấp nhận dữ liệu cũ của nghiệp vụ.
- Xóa cache riêng tư khi đăng xuất/chuyển tài khoản, hủy request phiên cũ; không persist tin nhắn/token/dữ liệu nhạy cảm tùy tiện.
- Không bỏ qua kiểm tra quyền, trạng thái tài khoản, giá hiện hành, điều kiện booking hoặc xác nhận thanh toán vì cache.

## 6. API Gateway và Nginx

| Kỹ thuật | Hướng thực hiện |
|---|---|
| Reactive I/O | Giữ WebFlux; không gọi blocking trong event loop. |
| HTTP Pool / Keep-Alive | Kiểm tra mặc định Reactor Netty, Nginx upstream; tinh chỉnh theo đo lường. |
| Timeout | Tách kết nối và response; cấu hình phù hợp REST, upload, AI và streaming/WebSocket. |
| Logging | INFO/WARN production, DEBUG tạm thời khi chẩn đoán; kiểm tra biến môi trường ghi đè. |
| Discovery | Giữ Eureka; tắt route tự sinh nếu không có client sử dụng; instance ID duy nhất khi đăng ký nhiều replica. |
| CORS | Giữ preflight maxAge hiện có; kiểm tra origin thực tế và tránh cấu hình trùng. |
| Compression / HTTP Cache | Nén văn bản phù hợp tại một tầng; cache asset tĩnh, không cache chung response riêng tư. |
| Monitoring | Đo Gateway latency, upstream latency, pool wait, lỗi và trạng thái kết nối. |

Tên thuộc tính cấu hình cần đối chiếu phiên bản Spring Boot/Spring Cloud trong pom.xml trước khi sửa. Không bật retry hoặc response cache toàn cục cho API nghiệp vụ.

## 7. Quy trình áp dụng từng chức năng

1. Ghi nhận baseline: URL, số request, TTFB, total, số Feign/SQL, p50/p95, lỗi và tải tài nguyên.
2. Đọc Controller → Service → Client → Repository → DTO và frontend API → hooks/context → component → WebSocket.
3. Chỉ ra đoạn code cụ thể gây xử lý thừa hoặc chờ; phân biệt sự kiện đã quan sát với giả thuyết.
4. Giảm số bản ghi và số lời gọi trước (pagination, projection, batch, deduplication), sau đó cache phù hợp và song song hóa phần độc lập còn lại.
5. Sửa phạm vi nhỏ, giữ API/nghiệp vụ/UI tương thích; kiểm tra lỗi, phân quyền, dữ liệu cũ, cạnh tranh đồng thời, reconnect và pagination.
6. Đo lại trong cùng điều kiện, phân biệt cache lạnh/nóng, tải đơn lẻ/đồng thời, tỷ lệ lỗi. Nếu không cải thiện hoặc gây hồi quy thì điều chỉnh/rollback.

## 8. Thứ tự triển khai Ocean

| Ưu tiên | Thành phần | File / nội dung cần kiểm tra |
|---|---|---|
| 1 | Gateway + baseline | pom.xml, application.yml, filters, Nginx; giảm DEBUG và đo từng tầng. |
| 2 | Chat Backend | MessageService, ChatRoomService, repositories, Feign, WebSocketConfig; sửa duplicate message_reads, phân trang, N+1. |
| 3 | Frontend Common + Chat | package.json, main/App, Axios, hooks/context, Chat pages, STOMP; Query Cache, chống request trùng, tải thêm. |
| 4 | Auth / Provider / Service / Area | Batch API, projection, cache dữ liệu tham chiếu, phân trang. |
| 5 | Booking / Search / Recommendation | Critical path, gọi độc lập song song, truy vấn, tận dụng Outbox hiện có. |
| 6 | Notification và service còn lại | Realtime, tác vụ phụ, tải theo nhu cầu. |
| 7 | Benchmark toàn hệ thống | So sánh trước/sau; kiểm tra chức năng và tài nguyên Kubernetes. |

Chat là chức năng thí điểm do đã quan sát thấy lỗi duplicate primary key ở message_reads và API có độ trễ bất thường. Chưa xác định được đây là nguyên nhân duy nhất; cần đo cả backend, MySQL, Feign, mạng và frontend.

## 9. Mẫu báo cáo khi sửa code

- Thành phần / file:
- Luồng hiện tại và điểm nghẽn có bằng chứng:
- Mã kỹ thuật áp dụng (BE/FE):
- Thay đổi code / API / dependency / cấu hình:
- Ảnh hưởng nghiệp vụ, phân quyền, database, UI:
- Kết quả trước / sau: p50, p95, số HTTP, số SQL, kích thước response, tỷ lệ lỗi, CPU/RAM:
- Kiểm thử hồi quy, điều kiện rollback:
- Trạng thái: Chưa kiểm tra / Đề xuất / Đã sửa / Đã kiểm thử / Đã xác nhận hiệu quả.

**Tiêu chí hoàn thành:** Không chỉ có thư viện hoặc code mới, mà phải có bằng chứng giảm thời gian chờ hoặc xử lý dư thừa, không làm tăng tỷ lệ lỗi hay phá vỡ nghiệp vụ. Mục tiêu tham khảo cho API đọc đơn giản là dưới 500 ms p95 trong điều kiện LAN ổn định và tải vừa phải; các API phức tạp cần ngân sách riêng. Không cam kết tốc độ khi chưa benchmark.
