QUY TẮC DEPLOY CHUNG CHO TOÀN BỘ SERVICE OCEAN - V3

1. Cấu trúc thư mục chuẩn

Trên Windows

E:\Project\ocean

Thư mục Kubernetes

E:\Project\ocean\k8s
├── ai-services/
├── backend/
│   ├── api-gateway/
│   ├── area-service/
│   ├── auth-service/
│   ├── booking-service/
│   ├── call-service/
│   ├── chat-service/
│   ├── chatbot-service/
│   ├── complaint-service/
│   ├── discovery-server/
│   ├── favorite-service/
│   ├── map-service/
│   ├── moderation-service/
│   ├── payment-service/
│   ├── provider-service/
│   ├── recommendation-service/
│   ├── review-service/
│   ├── search-service/
│   └── service-service/
├── common/
├── database/
├── frontend/
└── ingress/

Trên Control Plane

/home/control-plane/ocean/k8s

2. Phân loại service trước khi deploy

Loại A - Stateless, không có database

Ví dụ:

api-gateway
discovery-server
favorite-service nếu không dùng DB

Thông thường cần:

deployment.yaml
service.yaml
secret.yaml     # nếu có biến riêng/bí mật

Loại B - Có database riêng

Ví dụ:

auth-service
provider-service
service-service
search-service
booking-service
area-service
complaint-service
payment-service
review-service

Chuẩn:

backend/<service-name>/
├── deployment.yaml
├── service.yaml
└── secret.yaml

database/<service>-mysql/
├── pv.yaml
├── pvc.yaml
├── deployment.yaml
├── service.yaml
└── secret.yaml

Loại C - Có dependency phụ trợ

Ví dụ Redis, cache, realtime hoặc message broker:

Dependency phụ trợ
        ↓
Database nếu có
        ↓
Backend service

Không deploy backend trước khi dependency bắt buộc sẵn sàng.

Loại D - Có file upload cần giữ sau khi Pod recreate

Ngoài manifest backend, cần persistent storage cho file:

backend/<service-name>/
├── deployment.yaml
├── service.yaml
├── secret.yaml
├── uploads-pv.yaml
└── uploads-pvc.yaml

Ví dụ Complaint:

Database:
complaint-mysql-pvc
        ↓
/var/lib/mysql

Evidence:
complaint-uploads-pvc
        ↓
/app/uploads/complaints

Database và file upload không dùng chung PV.

3. Quy tắc tên file manifest

Tên file phải thống nhất, không dùng biến thể hoặc typo.

Database

pv.yaml
pvc.yaml
secret.yaml
service.yaml
deployment.yaml

Backend thông thường

secret.yaml
service.yaml
deployment.yaml

Backend có upload

secret.yaml
service.yaml
deployment.yaml
uploads-pv.yaml
uploads-pvc.yaml

Sau khi copy manifest lên Control Plane, luôn kiểm tra:

ls -la database/<service>-mysql
ls -la backend/<service-name>

Không chạy kubectl apply nếu tên file trên server không đúng với tên trong lệnh.

4. Quy tắc application.yml và biến môi trường

Không hard-code cấu hình phụ thuộc môi trường vào source.

Ví dụ:

server:
  port: 8080
  address: 0.0.0.0

spring:
  config:
    import: optional:file:.env[.properties]

  application:
    name: EXAMPLE-SERVICE

  datasource:
    url: ${DB_URL}
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}

  jpa:
    hibernate:
      ddl-auto: update

jwt:
  secret: ${JWT_SECRET}

eureka:
  client:
    register-with-eureka: true
    fetch-registry: true
    service-url:
      defaultZone: ${EUREKA_URL}

  instance:
    prefer-ip-address: true
    instance-id: ${spring.application.name}:${server.port}

Các biến thường gặp:

DB_URL
DB_USERNAME
DB_PASSWORD
JWT_SECRET
EUREKA_URL
API_KEY
MAIL_USERNAME
MAIL_PASSWORD
INTERNAL_SERVICE_KEY
REDIS_HOST
REDIS_PORT
*_UPLOAD_DIR

5. Quy tắc .env

.env chỉ dùng cho local development.

Ví dụ:

DB_URL=jdbc:mysql://localhost:3306/example_db
DB_USERNAME=root
DB_PASSWORD=123456
JWT_SECRET=...
EUREKA_URL=http://localhost:8761/eureka/

Kubernetes không dùng .env làm nguồn cấu hình runtime.

Kubernetes dùng:

ConfigMap
Secret
env trong Deployment

.env không được đóng vào Docker image.

6. Quy tắc đường dẫn upload

Không hard-code đường dẫn tuyệt đối của Windows hoặc Linux trong Java.

Nên cấu hình:

app:
  upload:
    complaint-dir: ${COMPLAINT_UPLOAD_DIR:uploads/complaints}

Java:

@Value("${app.upload.complaint-dir:uploads/complaints}")
private String complaintUploadDir;

Local:

COMPLAINT_UPLOAD_DIR=uploads/complaints

Kubernetes:

COMPLAINT_UPLOAD_DIR=/app/uploads/complaints

Phải phân biệt:

Đường dẫn vật lý:
/app/uploads/complaints/15/abc.jpg

URL lưu trong database:
/uploads/complaints/15/abc.jpg

Không lưu /app/... vào database nếu frontend truy cập file qua HTTP.

Nếu service public file qua Spring static resources, mount volume phải khớp với đường dẫn mà Spring đang đọc.

7. Quy tắc .dockerignore

Chuẩn chung:

.env
.git
.gitignore
.idea
.vscode
*.log

Service có upload local phải thêm:

uploads/

Không đóng file người dùng vào Docker image.

Nếu Dockerfile dùng:

COPY target/*.jar app.jar

thì không được exclude:

target/

8. Quy tắc Dockerfile Java

Chuẩn tham khảo:

FROM eclipse-temurin:21-jdk

WORKDIR /app

COPY target/*.jar app.jar

ENTRYPOINT ["java", "-Xms128m", "-Xmx256m", "-jar", "app.jar"]

Điều chỉnh heap Java theo từng service nếu cần.

9. Quy trình build và push image

Trên Windows:

cd E:\Project\ocean\backend\<service-name>

mvn clean package -DskipTests

docker build --no-cache -t kietm16a4/<service-name>:v1 .

docker run --rm --entrypoint sh kietm16a4/<service-name>:v1 -c "jar tf /app/app.jar | head"

docker push kietm16a4/<service-name>:v1

Chỉ push khi kiểm tra JAR trong image thành công.

Khi sửa code sau khi đã deploy, ưu tiên tag mới:

v1
v2
v3

Không nên tiếp tục dùng cùng một tag nếu muốn Kubernetes rollout rõ ràng và dễ rollback.

10. Quy tắc ConfigMap và Secret

Biến dùng chung, không bí mật đặt trong:

ocean-common-config

Ví dụ:

EUREKA_URL: "http://discovery-server:8761/eureka/"
SPRING_PROFILES_ACTIVE: "prod"

Thông tin nhạy cảm hoặc cấu hình riêng service có thể đặt trong Secret:

DB_URL
DB_USERNAME
DB_PASSWORD
JWT_SECRET
API_KEY
MAIL_PASSWORD

Backend:

envFrom:
  - configMapRef:
      name: ocean-common-config
  - secretRef:
      name: <service-name>-secret

Đường dẫn upload không phải secret, có thể đặt trực tiếp bằng env: hoặc ConfigMap riêng.

Nếu giá trị ConfigMap/Secret được đưa vào container bằng biến môi trường, Pod đang chạy không tự nhận giá trị mới. Sau khi cập nhật cần rollout lại Deployment tương ứng.

11. Quy tắc giao tiếp giữa các service

Không dùng IP Pod cố định.

Sai:

http://10.244.x.x:8087

Nếu gọi qua Kubernetes Service:

http://booking-service:8087

Nếu dùng Eureka/Feign:

@FeignClient(name = "BOOKING-SERVICE")

Trong Kubernetes:

EUREKA_URL=http://discovery-server:8761/eureka/

Không dùng localhost để gọi service khác.

12. Quy tắc database

Mỗi microservice sở hữu database riêng.

AUTH-SERVICE      -> auth-mysql      -> auth_db
PROVIDER-SERVICE  -> provider-mysql  -> provider_db
SERVICE-SERVICE   -> service-mysql   -> service_db
SEARCH-SERVICE    -> search-mysql    -> search_db
BOOKING-SERVICE   -> booking-mysql   -> booking_db
AREA-SERVICE      -> area-mysql      -> area_db
COMPLAINT-SERVICE -> complaint-mysql -> complaint_db

Backend chạy trong Kubernetes phải kết nối bằng Kubernetes Service name:

jdbc:mysql://<mysql-service>:3306/<database>

Ví dụ:

jdbc:mysql://complaint-mysql:3306/complaint_db

Không dùng:

jdbc:mysql://localhost:3306/complaint_db

trong Pod backend.

13. Quy tắc Persistent Volume cho database

Cluster Ocean hiện dùng Local PV thủ công.

Root chuẩn:

/var/lib/ocean/mysql/

Mỗi database có thư mục riêng:

/var/lib/ocean/mysql/auth-mysql
/var/lib/ocean/mysql/area-mysql
/var/lib/ocean/mysql/complaint-mysql
...

Luồng:

MySQL Pod
   ↓
/var/lib/mysql
   ↓
PVC
   ↓
PV
   ↓
/var/lib/ocean/mysql/<service>-mysql trên Worker

PV dùng:

persistentVolumeReclaimPolicy: Retain
storageClassName: manual

Không cho hai MySQL Pod dùng chung một thư mục Local PV.

14. Quy tắc Persistent Volume cho file upload

Root chuẩn:

/var/lib/ocean/uploads/

Ví dụ:

/var/lib/ocean/uploads/complaints

Mount vào đúng đường dẫn mà ứng dụng sử dụng:

volumeMounts:
  - name: complaint-uploads
    mountPath: /app/uploads/complaints

và:

volumes:
  - name: complaint-uploads
    persistentVolumeClaim:
      claimName: complaint-uploads-pvc

Ứng dụng:

COMPLAINT_UPLOAD_DIR=/app/uploads/complaints

File phải còn sau khi Pod backend bị recreate nếu PV/PVC vẫn còn.

15. Quy tắc PV/PVC và dung lượng

Khi có nhiều Local PV cùng:

storageClassName: manual
accessModes: ReadWriteOnce

nên bind PVC rõ ràng:

volumeName: <exact-pv-name>

Ví dụ:

spec:
  storageClassName: manual
  volumeName: complaint-mysql-pv

và:

spec:
  storageClassName: manual
  volumeName: complaint-uploads-pv

Điều này giúp tránh bind nhầm PV khác.

Lưu ý về capacity.storage

Ví dụ:

capacity:
  storage: 1Gi

với Local PV là dung lượng Kubernetes dùng để mô tả và ghép PV/PVC. Nó không tự tạo quota cứng 1Gi cho thư mục trên filesystem của worker.

PVC phải request dung lượng nhỏ hơn hoặc bằng PV tương ứng.

Dung lượng upload phải chọn theo nhu cầu hệ thống; không cần mặc định 5Gi nếu đồ án/test chỉ cần 1Gi.

16. Quy tắc Local PV và Worker Node

Local PV phải có nodeAffinity tới node chứa thư mục:

nodeAffinity:
  required:
    nodeSelectorTerms:
      - matchExpressions:
          - key: kubernetes.io/hostname
            operator: In
            values:
              - <worker-node>

Trước khi tạo PV:

kubectl get nodes

Chỉ chọn node đang:

Ready

Tạo thư mục trên chính worker đó.

Ví dụ:

sudo mkdir -p /var/lib/ocean/mysql/complaint-mysql
sudo mkdir -p /var/lib/ocean/uploads/complaints

Backend không dùng Local PV có thể chạy node khác database.

Backend mount Local PV upload sẽ bị scheduler ràng buộc theo node chứa PV đó.

Nếu worker chứa Local PV tắt, volume không tự di chuyển sang worker khác.

17. Quy tắc MySQL Deployment

Database một replica dùng:

strategy:
  type: Recreate

MySQL mount:

volumeMounts:
  - name: mysql-data
    mountPath: /var/lib/mysql

và:

volumes:
  - name: mysql-data
    persistentVolumeClaim:
      claimName: <service>-mysql-pvc

Probe tham khảo:

startupProbe:
  exec:
    command:
      - sh
      - -c
      - mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD"
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 18

readinessProbe:
  exec:
    command:
      - sh
      - -c
      - mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD"
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 6

livenessProbe:
  exec:
    command:
      - sh
      - -c
      - mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD"
  periodSeconds: 20
  timeoutSeconds: 5
  failureThreshold: 6

Không dùng liveness probe quá gắt trong thời gian MySQL khởi động.

18. Quy tắc tài nguyên

Java backend tham khảo:

resources:
  requests:
    cpu: "100m"
    memory: "256Mi"
  limits:
    cpu: "500m"
    memory: "512Mi"

MySQL tham khảo:

resources:
  requests:
    cpu: "200m"
    memory: "512Mi"
  limits:
    cpu: "1000m"
    memory: "1Gi"

AI service phải cấu hình riêng theo model.

19. Quy tắc Deployment strategy

Database một replica + Local PV

strategy:
  type: Recreate

Backend một replica + Local PV upload

Nên dùng:

strategy:
  type: Recreate

để tránh hai Pod cùng thao tác trên cùng filesystem trong lúc rollout.

Stateless backend

Có thể dùng RollingUpdate mặc định.

20. Quy tắc Kubernetes Service

Backend nội bộ dùng:

type: ClusterIP

Ví dụ:

apiVersion: v1
kind: Service
metadata:
  name: example-service
  namespace: ocean

spec:
  selector:
    app: example-service

  ports:
    - port: 8080
      targetPort: 8080

  type: ClusterIP

Không mở NodePort riêng cho từng backend nếu hệ thống đã đi qua API Gateway.

21. Kiểm tra manifest trước khi apply

Trước khi deploy manifest mới hoặc vừa chỉnh sửa, nên kiểm tra client-side:

kubectl apply --dry-run=client -f <file>.yaml

Ví dụ:

kubectl apply --dry-run=client -f database/complaint-mysql/deployment.yaml

Sau đó mới:

kubectl apply -f database/complaint-mysql/deployment.yaml

Nếu lệnh báo file không tồn tại, kiểm tra tên file:

ls -la database/complaint-mysql

Không đoán tên file.

22. Copy manifest lên Control Plane và ghi đè

Từ Windows:

scp -r "E:\Project\ocean\k8s" control-plane@192.168.1.39:/home/control-plane/ocean/

Lệnh scp -r:

ghi đè file trùng tên;

tạo file/thư mục mới;

không xóa file cũ chỉ tồn tại trên server.

Vì vậy nếu từng có file sai tên hoặc file cũ, ví dụ:

depoyment.yaml
kubectldeployment.yaml

thì copy lại k8s không tự xóa chúng.

Nếu cần làm sạch manifest của riêng một service, chỉ xóa thư mục manifest tương ứng trên Control Plane, không xóa tài nguyên Kubernetes:

rm -rf ~/ocean/k8s/database/<service>-mysql
rm -rf ~/ocean/k8s/backend/<service-name>

Sau đó copy lại từ Windows.

Không dùng:

rm -rf ~/ocean/k8s

trừ khi thực sự muốn thay toàn bộ bộ manifest.

Sau khi copy:

cd ~/ocean/k8s

ls -la database/<service>-mysql
ls -la backend/<service-name>

23. Thứ tự deploy service có database

1. Chuẩn hóa application.yml
2. Tạo .env local
3. Build JAR
4. Build Docker image
5. Verify JAR trong image
6. Push image
7. Kiểm tra node Ready
8. Tạo thư mục Local PV trên worker
9. Validate manifest
10. Apply database PV
11. Apply database PVC
12. Kiểm tra PVC = Bound
13. Apply DB Secret
14. Apply DB Service
15. Apply DB Deployment
16. Chờ DB = 1/1 Running
17. Kiểm tra mysqladmin ping
18. Import dữ liệu nếu cần
19. Apply Backend Secret
20. Apply Backend Service
21. Apply Backend Deployment
22. Chờ Backend = 1/1 Running
23. Kiểm tra env
24. Kiểm tra log
25. Kiểm tra Eureka
26. Test API qua Gateway

Không deploy database nếu PVC còn Pending.

24. Thứ tự deploy service có database + file upload

1. Chuẩn hóa source và env
2. Build JAR
3. Build/verify/push image
4. Chọn worker Ready
5. Tạo thư mục database trên worker
6. Tạo thư mục upload trên worker
7. Validate manifest
8. Apply DB PV/PVC
9. Apply Upload PV/PVC
10. Xác nhận tất cả PVC = Bound
11. Deploy database
12. Kiểm tra database
13. Import DB nếu cần
14. Deploy backend
15. Kiểm tra *_UPLOAD_DIR
16. Kiểm tra mount có quyền ghi
17. Kiểm tra Eureka
18. Test API
19. Upload thử file
20. Recreate Pod backend khi cần kiểm thử persistence
21. Xác nhận file vẫn còn

Database storage và upload storage phải kiểm tra độc lập.

25. Quy tắc dữ liệu hiện có

ddl-auto: update chỉ tạo hoặc cập nhật schema.

Nó không copy dữ liệu local lên Kubernetes.

Database local cần giữ:

mysqldump
   ↓
copy dump lên Control Plane
   ↓
import vào MySQL Kubernetes

File upload local cần giữ phải copy riêng vào storage tương ứng.

Không trông chờ Docker image mang dữ liệu người dùng cũ theo.

26. Kiểm tra PV/PVC

kubectl get pv
kubectl get pvc -n ocean

Hoặc riêng một service:

kubectl get pv | grep <service>
kubectl get pvc -n ocean | grep <service>

PVC phải ở trạng thái:

Bound

Nếu Pending, dừng và kiểm tra:

volumeName
storageClassName
capacity
accessModes
nodeAffinity
thư mục Local PV
node Ready

27. Kiểm tra Pod

kubectl get pods -n ocean -o wide

Hoặc:

kubectl get pods -n ocean -o wide | grep <service>

Pod backend/database bình thường phải:

READY 1/1
STATUS Running

Nếu lỗi:

kubectl describe pod <pod-name> -n ocean
kubectl logs -n ocean <pod-name> --tail=200

Container vừa restart:

kubectl logs -n ocean <pod-name> --previous --tail=200

28. Kiểm tra Service và Endpoint

kubectl get svc -n ocean
kubectl get endpoints <service-name> -n ocean

Endpoint trống thì kiểm tra:

selector
Pod labels
Pod readiness
Node Ready
network

Không kết luận lỗi Gateway trước khi endpoint backend tồn tại.

29. Kiểm tra biến môi trường, volume và log

Environment

kubectl exec -n ocean deployment/<service-name> -- printenv

Service có database:

kubectl exec -n ocean deployment/<service-name> -- printenv | grep -E 'DB_|EUREKA|SPRING'

Service có upload:

kubectl exec -n ocean deployment/<service-name> -- printenv | grep -E 'UPLOAD|DB_|EUREKA|SPRING'

Không được còn DB URL localhost trong backend Kubernetes.

Volume upload

kubectl exec -n ocean deployment/<service-name> -- \
sh -c 'ls -ld /app/uploads/<folder>'

Test quyền ghi nếu cần:

kubectl exec -n ocean deployment/<service-name> -- \
sh -c 'touch /app/uploads/<folder>/.write-test && rm /app/uploads/<folder>/.write-test'

Log

kubectl logs -n ocean deployment/<service-name> --tail=200

Database:

kubectl logs -n ocean deployment/<service>-mysql --tail=200

30. Kiểm tra database

MySQL:

kubectl exec -n ocean deployment/<service>-mysql -- sh -c \
'mysqladmin ping -h 127.0.0.1 -uroot -p"$MYSQL_ROOT_PASSWORD"'

Kết quả mong đợi:

mysqld is alive

Kiểm tra bảng:

kubectl exec -n ocean deployment/<service>-mysql -- sh -c \
'mysql -u"$MYSQL_USER" -p"$MYSQL_PASSWORD" "$MYSQL_DATABASE" -e "SHOW TABLES;"'

31. Kiểm tra Eureka và Gateway

Service dùng Eureka phải xuất hiện trạng thái:

UP

Có thể kiểm tra log:

kubectl logs -n ocean deployment/<service-name> --tail=300 | \
grep -i -E "eureka|registration"

Luồng kiểm tra:

Client
  ↓
API Gateway
  ↓
Eureka / Kubernetes network
  ↓
Backend
  ↓
Database / Volume

Nếu frontend lỗi, kiểm tra lần lượt:

Pod
↓
Service
↓
Endpoint
↓
Environment
↓
Database/Dependency
↓
Eureka
↓
Gateway
↓
Frontend

32. Quy trình cập nhật một service đã deploy

Nếu chỉ sửa source backend:

1. mvn clean package
2. Build image tag mới
3. Verify image
4. Push image
5. Sửa image trong deployment.yaml
6. Copy manifest
7. Kiểm tra tên file trên Control Plane
8. kubectl apply deployment.yaml
9. kubectl rollout status
10. Kiểm tra Pod/log

Không deploy lại database/PV/PVC nếu storage không thay đổi.

Nếu chỉ thay đổi Secret/ConfigMap được inject bằng biến môi trường:

kubectl apply -f <secret-or-configmap>.yaml
kubectl rollout restart deployment/<service-name> -n ocean
kubectl rollout status deployment/<service-name> -n ocean

Nếu sử dụng cùng một image tag và Deployment spec không đổi, kubectl apply không đảm bảo tạo Pod mới. Ưu tiên image tag mới.

33. Rollback

Xem lịch sử:

kubectl rollout history deployment/<service-name> -n ocean

Rollback:

kubectl rollout undo deployment/<service-name> -n ocean

Rollback backend không đồng nghĩa rollback database.

Migration/schema không tương thích phải xử lý riêng.

34. Quy tắc an toàn

Không tùy tiện:

xóa PV/PVC
xóa /var/lib/ocean/mysql/...
xóa /var/lib/ocean/uploads/...
restart/xóa MySQL Pod khi chưa xác nhận persistence
restart Calico
delete Calico Pod
kubeadm reset
docker system prune -a

Không vì một service lỗi mà restart toàn cluster.

Không xóa dữ liệu Local PV để xử lý lỗi application.

Nếu dữ liệu quan trọng, backup trước khi thay đổi storage.

35. Checklist chuẩn

Source

[ ] application.yml không hard-code môi trường deploy
[ ] .env chỉ dùng local
[ ] DB URL dùng biến môi trường nếu có DB
[ ] Eureka URL dùng biến môi trường
[ ] dependency không dùng localhost/IP Pod cố định
[ ] upload path dùng biến môi trường nếu có upload
[ ] URL lưu DB khác với filesystem path khi cần public file

Docker

[ ] mvn clean package thành công
[ ] Dockerfile đúng
[ ] .dockerignore có .env
[ ] .dockerignore có uploads/ nếu có file người dùng
[ ] target/ không bị ignore
[ ] image build thành công
[ ] JAR trong image hợp lệ
[ ] image đã push
[ ] image tag đúng với deployment.yaml

Manifest

[ ] tên file đúng chuẩn
[ ] không còn file typo/stale trên Control Plane
[ ] kubectl dry-run không lỗi
[ ] namespace = ocean

Database

[ ] thư mục Local PV tồn tại trên worker Ready
[ ] PV đúng nodeAffinity
[ ] PVC đúng volumeName
[ ] PVC = Bound
[ ] Secret đúng
[ ] Service đúng
[ ] MySQL = 1/1 Running
[ ] mysqld is alive

Upload storage nếu có

[ ] thư mục upload tồn tại trên worker
[ ] Upload PV/PVC riêng
[ ] Upload PVC = Bound
[ ] mountPath khớp *_UPLOAD_DIR
[ ] container ghi được file
[ ] URL lưu database không phải filesystem path
[ ] Pod recreate vẫn còn file

Backend

[ ] Secret đúng
[ ] ConfigMap chung được mount
[ ] Service ClusterIP đúng port
[ ] Deployment đúng image
[ ] Pod = 1/1 Running
[ ] Endpoint tồn tại
[ ] env thực tế đúng
[ ] Log không có lỗi nghiêm trọng
[ ] Eureka = UP
[ ] Gateway route hoạt động

36. Công thức deploy chuẩn Ocean

Service có database

SOURCE
→ ENV
→ BUILD
→ IMAGE
→ VERIFY
→ PUSH
→ DB PV/PVC
→ DATABASE READY
→ BACKEND
→ EUREKA
→ GATEWAY
→ CLIENT

Service có database + file upload

SOURCE
→ ENV
→ BUILD
→ IMAGE
→ VERIFY
→ PUSH
→ DB PV/PVC
→ UPLOAD PV/PVC
→ DATABASE READY
→ BACKEND + UPLOAD MOUNT
→ EUREKA
→ GATEWAY
→ CLIENT

Service không có database

SOURCE
→ ENV
→ BUILD
→ IMAGE
→ VERIFY
→ PUSH
→ SERVICE
→ DEPLOYMENT
→ EUREKA nếu có
→ API

37. Nguyên tắc cuối cùng

Mỗi lần deploy chỉ thay đổi đúng thành phần cần thay đổi.

Chỉ chuyển sang bước tiếp theo khi bước hiện tại đã được xác nhận hoạt động.

Luôn chẩn đoán theo từng tầng:

Source
↓
Image
↓
Manifest
↓
Pod
↓
Environment
↓
Volume
↓
Database/Dependency
↓
Kubernetes Service
↓
Eureka
↓
Gateway
↓
Frontend
