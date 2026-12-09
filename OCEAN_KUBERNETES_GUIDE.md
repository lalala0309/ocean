# OCEAN — Hướng dẫn đặt tên và quản lý cấu hình Kubernetes

Áp dụng cho cụm `ocean-cloud-cluster`, namespace `ocean-prod`. Namespace `ocean-test` dành cho kiểm thử độc lập. Tài liệu ghi nhận cấu hình đã thống nhất và các quy ước đề xuất cho những dịch vụ chưa triển khai.

## 1. Quy ước đặt tên

Dùng chữ thường, số và dấu gạch ngang cho tên tài nguyên Kubernetes; dùng dấu gạch dưới cho tên database và tài khoản MySQL. Không đưa mật khẩu, token hoặc số phiên bản image vào tên tài nguyên ổn định.

| Tài nguyên | Quy ước | Ví dụ |
|---|---|---|
| Deployment | `ocean-<service>-service` (dịch vụ nghiệp vụ) | `ocean-area-service` |
| Container | `<service>-service` | `area-service` |
| Service | Trùng tên Deployment | `ocean-area-service` |
| ConfigMap riêng | `<deployment>-config` | `ocean-area-service-config` |
| ConfigMap dùng chung | `ocean-common-config` | `ocean-common-config` |
| Secret dùng chung | `ocean-common-secret` | JWT |
| Secret thông tin DB | `ocean-<service>-db-credentials` | `ocean-area-db-credentials` |
| Secret nghiệp vụ riêng | `ocean-<service>-service-secret` | `ocean-auth-service-secret` |
| StatefulSet database | `ocean-<engine>` | `ocean-mysql` |
| Secret quản trị DB | `ocean-<engine>-credentials` | `ocean-mysql-credentials` |
| PVC ứng dụng | `ocean-<service>-<purpose>` | `ocean-booking-uploads` |
| Ingress | `ocean-<component>-ingress` | `ocean-api-ingress` |
| TLS Secret | `ocean-<component>-tls` | `ocean-api-tls` |
| Database MySQL | `<service>_db` | `area_db` |
| Tài khoản MySQL | `ocean_<service>_user` | `ocean_area_user` |
| ExternalSecret | Tên Secret đích (nếu tạo thủ công) | `ocean-area-db-credentials` |

Các ngoại lệ giữ đúng tên hiện tại: `ocean-discovery-server`, `ocean-api-gateway`, `ocean-discovery-ingress`, `ocean-eureka-tls`, `ocean-api-ingress`, `ocean-api-tls`. PVC MySQL được StatefulSet tự sinh tên `data-ocean-mysql-0`, không đổi tên thủ công.

### Labels và selector

```yaml
labels:
  app: ocean-area-service
  project: ocean
  component: area
  environment: production
  tier: backend
```

Service phải có `spec.selector.app: ocean-area-service` khớp label trên Pod. Label metadata của Service không thay thế selector. Khi dùng tài nguyên do Data Services sinh, giữ nguyên các selector quản lý của KubeControl.

## 2. Danh mục triển khai

| Thành phần | Deployment / Service | Database dự kiến | Secret DB |
|---|---|---|---|
| Eureka | ocean-discovery-server | — | — |
| API Gateway | ocean-api-gateway | — | — |
| Area | ocean-area-service | area_db | ocean-area-db-credentials |
| Auth | ocean-auth-service | auth_db | ocean-auth-db-credentials |
| Provider | ocean-provider-service | provider_db | ocean-provider-db-credentials |
| Service | ocean-service-service | service_db | ocean-service-db-credentials |
| Search | ocean-search-service | search_db | ocean-search-db-credentials |
| Booking | ocean-booking-service | booking_db | ocean-booking-db-credentials |
| Payment | ocean-payment-service | payment_db | ocean-payment-db-credentials |
| Review | ocean-review-service | review_db | ocean-review-db-credentials |
| Chat | ocean-chat-service | chat_db | ocean-chat-db-credentials |
| Complaint | ocean-complaint-service | complaint_db | ocean-complaint-db-credentials |
| Notification | ocean-notification-service | notification_db | ocean-notification-db-credentials |
| Recommendation | ocean-recommendation-service | recommendation_db (nếu ứng dụng dùng) | ocean-recommendation-db-credentials (nếu cần) |
| Map | ocean-map-service | Redis; không tạo map_db | Secret Redis nếu có xác thực |
| Call | ocean-call-service | Kiểm tra cấu hình thực tế | Chỉ tạo nếu cần |
| Chatbot / AI | ocean-chatbot-service / ocean-ai-moderation-service | Kiểm tra cấu hình thực tế | Chỉ tạo nếu cần |

Danh sách là quy ước đặt tên, không phải xác nhận mọi database, image hay dependency đã tồn tại. Cổng đã xác nhận: Eureka 8761, Gateway 8080, Area 8086, MySQL 3306. Các cổng còn lại lấy từ application.yml và image tương ứng, không tự suy đoán.

## 3. ConfigMap dùng chung — tái sử dụng

Không tạo lại nếu `ocean-common-config` đã tồn tại. Đây là cấu hình Eureka được sử dụng cho Gateway và các client đọc những biến tương ứng.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: ocean-common-config
  namespace: ocean-prod
data:
  EUREKA_URL: "http://ocean-discovery-server:8761/eureka/"
  EUREKA_REGISTER_WITH_EUREKA: "true"
  EUREKA_FETCH_REGISTRY: "true"
  EUREKA_PREFER_IP_ADDRESS: "true"
```

Không gắn ConfigMap này vào Eureka Server nếu nó làm thay đổi cấu hình standalone. Không đưa `SERVER_PORT`, `SPRING_APPLICATION_NAME`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` vào cấu hình dùng chung. Không đưa `EUREKA_INSTANCE_ID` cố định vào dùng chung. Khi mở rộng replica, mỗi Pod phải có instance ID riêng; ưu tiên dùng tên Pod qua Downward API hoặc kiểm chứng HOSTNAME thực tế và cấu hình Spring tương ứng.

## 4. ConfigMap riêng API Gateway

Đã triển khai. Mẫu dưới đây là cấu hình khuyến nghị cho môi trường VPN; không cần tạo lại nếu cấu hình hiện tại hoạt động.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: ocean-api-gateway-config
  namespace: ocean-prod
data:
  SERVER_PORT: "8080"
  SERVER_ADDRESS: "0.0.0.0"
  SPRING_APPLICATION_NAME: "api-gateway"
  GATEWAY_DISCOVERY_ENABLED: "false"
  GATEWAY_LOWERCASE_SERVICE_ID: "true"
  CORS_ALLOWED_ORIGIN_PATTERNS: "http://localhost:[*],http://127.0.0.1:[*],http://192.168.*.*:[*],https://ocean.test:[*],https://*.ocean.test:[*]"
  GATEWAY_LOG_LEVEL: "INFO"
  REACTOR_NETTY_CLIENT_LOG_LEVEL: "INFO"
  REACTOR_NETTY_SERVER_LOG_LEVEL: "INFO"
```

- Discovery Locator tắt nhưng Eureka client và route `lb://` khai báo thủ công vẫn được sử dụng.
- CORS chỉ có hiệu lực nếu Java class đọc biến này và áp dụng đúng `allowedOriginPatterns`. Kiểm thử preflight thực tế.
- Cấu hình đã thảo luận trước đó còn có `https://ocean.com:[*],https://*.ocean.com:[*]`. Chỉ thêm khi kiểm soát tên miền hoặc trong môi trường thử nghiệm cô lập; không cấp quyền CORS cho tên miền bên thứ ba trong production. Cấu hình production nên giới hạn origin và cổng cụ thể.
- Nếu ConfigMap hiện tại có `EUREKA_INSTANCE_ID`, kiểm tra giá trị đăng ký thực tế; Kubernetes không tự nội suy cú pháp `${...}` trong ConfigMap. Có thể dùng env riêng lấy tên Pod và cấu hình Spring rõ ràng nếu cần scale.

## 5. ConfigMap riêng Area Service

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: ocean-area-service-config
  namespace: ocean-prod
  labels:
    app: ocean-area-service
    project: ocean
    component: area
    environment: production
data:
  SERVER_PORT: "8086"
  SERVER_ADDRESS: "0.0.0.0"
  SPRING_APPLICATION_NAME: "AREA-SERVICE"
  DB_URL: "jdbc:mysql://ocean-mysql:3306/area_db"
  JPA_DDL_AUTO: "update"
  JPA_SHOW_SQL: "false"
  AREA_BOUNDARIES_DIR: "geographic-data/geojson"
```

Giữ `update` theo cấu hình hiện tại của ứng dụng; với production có migration quản lý schema, cân nhắc `validate`. Kiểm tra Docker Image có dữ liệu GeoJSON đúng đường dẫn tương đối với working directory. Nếu thiếu, bổ sung vào image hoặc volume phù hợp. Không sao chép dữ liệu bí mật vào ConfigMap.

## 6. Secret dùng chung — JWT

Tên: `ocean-common-secret`, namespace `ocean-prod`.

| Key | Giá trị |
|---|---|
| JWT_SECRET | Khóa JWT hiện có, giống nhau giữa các dịch vụ cần ký/xác minh token |
| JWT_EXPIRATION_MS | `86400000` (24 giờ), giữ theo cấu hình hiện tại |

Tạo bằng Managed Secrets của Ocean-Control, lưu giá trị trong Vault và đồng bộ qua ESO nếu chức năng đã sẵn sàng. Không tạo một khóa JWT khác cho mỗi service; nếu đổi khóa cần kế hoạch chuyển đổi token. Không ghi khóa thật vào README, Git hoặc YAML chia sẻ. Thời hạn token không phải bí mật nhưng hiện giữ chung trong Secret để tương thích quy ước đã thống nhất.

Mẫu cấu trúc tham khảo (không apply nguyên mẫu; không tạo Secret thủ công trùng với Secret do ESO quản lý):

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: ocean-common-secret
  namespace: ocean-prod
type: Opaque
stringData:
  JWT_SECRET: "<NHAP_KHOA_JWT_QUA_QUY_TRINH_AN_TOAN>"
  JWT_EXPIRATION_MS: "86400000"
```

Chỉ gắn Secret JWT vào những ứng dụng thực sự cần nó. Theo application.yml hiện có, Gateway và Eureka không cần Secret này; Area Service cần cả hai key.

## 7. Secret database và Secret nghiệp vụ riêng

### MySQL quản trị

Data Service: `ocean-mysql`, MySQL 8.4, STANDARD, ClusterIP 3306, PVC 5Gi `ocean-nfs` Retain, CPU request 500m / limit 2000m, RAM request 512Mi / limit 2Gi. Secret `ocean-mysql-credentials` chứa `MYSQL_ROOT_PASSWORD` (đã xác nhận qua Pod spec). Không gắn Secret quản trị MySQL vào Microservice.

### Provision Access cho từng database

| Trường | Area Service |
|---|---|
| Data Service | ocean-mysql |
| Database | area_db |
| Namespace | ocean-prod |
| Application Service | area-service |
| DB Username | ocean_area_user |
| Managed Secret | ocean-area-db-credentials |

Tạo database trước, cấp quyền trên đúng database, dùng mật khẩu riêng do hệ thống tạo hoặc người quản trị cung cấp an toàn. Với JPA update cần quyền DDL phù hợp; không cấp quyền toàn bộ MySQL. Import SQL vào đúng schema, kiểm tra file không chuyển sang database khác hoặc xóa dữ liệu ngoài phạm vi.

Các key mà Area Service yêu cầu:

| Key | Mục đích |
|---|---|
| DB_USERNAME | ocean_area_user |
| DB_PASSWORD | Mật khẩu tài khoản Area |

Không giả định Provision Access sinh đúng tên key: kiểm tra Secret đích. Nếu tên key khác, ánh xạ `secretKeyRef` hoặc cấu hình Managed Secret để xuất đúng tên, thay vì sao chép mật khẩu thủ công. DB_URL được đặt trong ConfigMap riêng; nếu Secret tự sinh cũng có DB_URL, kiểm tra không bị ghi đè sai khi dùng envFrom.

### Secret nghiệp vụ riêng

- `ocean-auth-service-secret`: Google OAuth, email và khóa riêng nếu ứng dụng yêu cầu.
- `ocean-payment-service-secret`: SePay và các khóa riêng nếu ứng dụng yêu cầu.
- `ocean-<service>-service-secret`: chỉ tạo khi application.yml hoặc source đọc biến bí mật tương ứng.

Không đoán tên key cho các dịch vụ chưa kiểm tra source. Một service có thể dùng đồng thời Secret JWT, Secret DB và Secret nghiệp vụ riêng.

## 8. Gắn cấu hình vào Deployment

Trên Ocean-Control, chọn namespace `ocean-prod` → Deployments → Create Deployment → Environment.

| Thành phần | ConfigMaps | Secrets |
|---|---|---|
| Eureka | Không cần theo cấu hình hiện tại | Không cần |
| Gateway | ocean-common-config, ocean-api-gateway-config | Không cần theo cấu hình đã gửi |
| Area | ocean-common-config, ocean-area-service-config | ocean-common-secret, ocean-area-db-credentials |
| Các service khác | ocean-common-config + ConfigMap riêng nếu phù hợp | Chỉ những Secret thực sự cần |

Ví dụ đoạn manifest Area Service (không phải Deployment hoàn chỉnh):

```yaml
envFrom:
  - configMapRef:
      name: ocean-common-config
  - configMapRef:
      name: ocean-area-service-config
  - secretRef:
      name: ocean-common-secret
  - secretRef:
      name: ocean-area-db-credentials
```

Nếu cần ánh xạ key riêng, dùng `env.valueFrom.secretKeyRef` với tên key thực tế. Tránh trùng tên biến; biến `env` khai báo trực tiếp ưu tiên hơn `envFrom`, và nguồn envFrom sau có thể ghi đè nguồn trước. ConfigMap/Secret đưa vào biến môi trường không tự cập nhật trong container đang chạy: sau khi đồng bộ thành công, thực hiện rollout restart có kiểm soát.

## 9. Service, Ingress và TLS

| Thành phần | Service port | Ingress host | TLS Secret |
|---|---|---|---|
| Eureka | 8761 | eureka.ocean.test | ocean-eureka-tls |
| Gateway | 8080 | api.ocean.test | ocean-api-tls |
| Area | 8086 | Không cần | Không cần |
| MySQL | 3306 | Không tạo | Không tạo Ingress TLS |

Traefik NodePort HTTP 30675, HTTPS 30539. Truy cập quản trị qua Tailscale; file hosts Windows ánh xạ eureka.ocean.test và api.ocean.test đến 10.148.0.2. Chứng chỉ tự ký cần xác minh fingerprint và thiết lập trust trên từng thiết bị. Không mở MySQL, Eureka quản trị hoặc Vault ra Internet. HTTPS Ingress dùng `websecure`, TLS Secret cùng namespace. Các microservice gọi Eureka qua Service DNS nội bộ, không qua HTTPS Dashboard.

## 10. Kiểm tra trước và sau khi triển khai

```bash
kubectl get configmap -n ocean-prod
kubectl get secret -n ocean-prod
kubectl get externalsecrets,secretstores -n ocean-prod
kubectl get pods -n vault
kubectl get pods -n external-secrets
kubectl get pods,svc,endpoints,pvc,ingress -n ocean-prod
```

Kiểm tra tên key Secret mà không in giá trị:

```bash
kubectl get secret ocean-area-db-credentials -n ocean-prod \
  -o go-template='{{range $k,$v := .data}}{{$k}}{{"\n"}}{{end}}'
```

Kiểm tra database sau import:

```bash
kubectl exec -n ocean-prod ocean-mysql-0 -- \
  sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -e "USE area_db; SHOW TABLES;"'
```

Kiểm tra Area Service sau khi triển khai:

```bash
kubectl logs -n ocean-prod deployment/ocean-area-service --tail=100
kubectl get endpoints ocean-area-service -n ocean-prod
```

Xem Eureka Dashboard để xác nhận AREA-SERVICE UP và IP đăng ký đúng Pod IP. Kiểm thử API qua Gateway bằng trình duyệt đã tin cậy chứng chỉ hoặc curl với chứng chỉ CA/trust phù hợp:

```bash
curl --cacert /path/to/ocean-api.crt \
  --resolve api.ocean.test:30539:10.148.0.2 \
  https://api.ocean.test:30539/api/areas/provinces
```

Thay đường dẫn chứng chỉ bằng file công khai đã xác minh. API có thể cần token tùy cấu hình bảo mật. HTTP 503 khi chưa có instance AREA-SERVICE là kết quả dự kiến; sau khi đăng ký cần kiểm tra phản hồi nghiệp vụ và dữ liệu thật.

## 11. Lưu ý vận hành và tiến độ hiện tại

- Eureka và Gateway đã triển khai, Gateway đã đăng ký Eureka, Ingress HTTPS đã phản hồi. Eureka đã được tin cậy trên Windows; trust Gateway cần kiểm chứng riêng.
- MySQL đã đạt 1/1 Running sau khi sửa quyền sở hữu đúng thư mục volume trên NFS Server. Giữ root_squash; không chmod 777 hoặc chown toàn bộ export. PVC 5Gi là dung lượng đã chọn, NFS không nhất thiết thực thi quota theo PVC. Không xóa PVC để sửa lỗi thông thường.
- Area Service: tạo area_db, Provision Access, kiểm tra key Secret, import SQL, chuẩn bị JWT Secret, rồi tạo Deployment và Service. Chưa xác nhận các bước này đã hoàn tất.
- Vault/ESO đã có hạ tầng và MySQL Secret đã xuất hiện; cần kiểm tra trạng thái Vault, ExternalSecret Ready và nguồn đồng bộ thực tế trước khi khẳng định mọi Secret được quản lý bởi Vault.
- Namespace ocean-test dùng tài nguyên và Secret độc lập. Không sao chép thông tin production sang test nếu không cần thiết.
- Khi đổi ConfigMap hoặc Secret, kiểm tra các ứng dụng đang sử dụng trước khi rollout. Sao lưu database và Vault; không công khai root token, private key hoặc mật khẩu.
