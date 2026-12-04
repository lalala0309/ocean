# ============================================================
# STAGE 1 - BUILD REACT / VITE
# ============================================================

FROM node:22-alpine AS build

WORKDIR /app

# Tận dụng Docker Layer Cache.
# Chỉ cài lại dependency khi package thay đổi.
COPY package*.json ./

RUN npm ci

# Sao chép mã nguồn frontend.
COPY . .

# Build production.
RUN npm run build


# ============================================================
# STAGE 2 - NGINX PRODUCTION
# ============================================================

FROM nginx:alpine

# Chỉ sao chép kết quả build.
# Không mang node_modules vào production image.
COPY --from=build /app/dist /usr/share/nginx/html

# Template Nginx hỗ trợ biến môi trường Kubernetes.
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Chỉ thay thế biến API_GATEWAY_URL trong template.
# Không thay thế nhầm các biến nội bộ của Nginx.
ENV NGINX_ENVSUBST_FILTER=^API_GATEWAY_URL$

# Tạo runtime-config.js mỗi khi container khởi động.
COPY docker-entrypoint.sh /docker-entrypoint.d/30-runtime-config.sh

# Cấp quyền thực thi và xử lý xuống dòng Windows CRLF.
RUN sed -i 's/\r$//' /docker-entrypoint.d/30-runtime-config.sh \
    && chmod +x /docker-entrypoint.d/30-runtime-config.sh

EXPOSE 80

# Giữ entrypoint mặc định của Nginx.
CMD ["nginx", "-g", "daemon off;"]
