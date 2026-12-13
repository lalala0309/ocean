SET NAMES utf8mb4;

CREATE TABLE `service_views` (
    `id` bigint NOT NULL AUTO_INCREMENT,
    `service_id` bigint NOT NULL,
    `user_id` bigint NOT NULL,
    `viewed_at` datetime(6) NOT NULL,

    PRIMARY KEY (`id`),

    KEY `idx_service_views_user_service_time` (
        `user_id`,
        `service_id`,
        `viewed_at`
    )
) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;
