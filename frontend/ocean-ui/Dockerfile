# ============================================================
# STAGE 1 - BUILD REACT / VITE
# ============================================================

FROM node:22-alpine AS build

WORKDIR /app

# ============================================================
# DEPENDENCIES
# ============================================================

COPY package*.json ./

RUN npm ci

# ============================================================
# TIMEZONE CONFIGURATION
# ============================================================

# Múi giờ dữ liệu Backend.
ARG VITE_API_TIMESTAMP_OFFSET=Z

ENV VITE_API_TIMESTAMP_OFFSET=${VITE_API_TIMESTAMP_OFFSET}

# Múi giờ dữ liệu thanh toán.
ARG VITE_PAYMENT_TIMESTAMP_OFFSET=Z

ENV VITE_PAYMENT_TIMESTAMP_OFFSET=${VITE_PAYMENT_TIMESTAMP_OFFSET}

# Múi giờ lịch đặt trước.
ARG VITE_BOOKING_SCHEDULE_OFFSET=+07:00

ENV VITE_BOOKING_SCHEDULE_OFFSET=${VITE_BOOKING_SCHEDULE_OFFSET}

# ============================================================
# BUILD APPLICATION
# ============================================================

COPY . .

RUN npm run build


# ============================================================
# STAGE 2 - NGINX PRODUCTION
# ============================================================

FROM nginx:alpine

# Sao chép kết quả build.
COPY --from=build /app/dist /usr/share/nginx/html

# Cấu hình Nginx.
COPY nginx.conf /etc/nginx/templates/default.conf.template

# Cấu hình biến môi trường API Gateway.
ENV NGINX_ENVSUBST_FILTER=^API_GATEWAY_URL$

# ============================================================
# RUNTIME CONFIGURATION
# ============================================================

COPY docker-entrypoint.sh /docker-entrypoint.d/30-runtime-config.sh

# Chuẩn hóa định dạng và cấp quyền thực thi.
RUN sed -i 's/\r$//' /docker-entrypoint.d/30-runtime-config.sh \
    && chmod +x /docker-entrypoint.d/30-runtime-config.sh

# ============================================================
# START NGINX
# ============================================================

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
