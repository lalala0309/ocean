-- ============================================================
-- OCEAN PLATFORM
-- Database: call_db
-- Service: CALL-SERVICE
-- Character Set: utf8mb4
-- Description: Clean database schema
-- ============================================================

SET NAMES utf8mb4;
SET TIME_ZONE = '+00:00';

SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- DROP EXISTING OBJECTS
-- Chỉ thực hiện khi khởi tạo lại database sạch.
-- ============================================================

DROP VIEW IF EXISTS `v_call_history`;
DROP TABLE IF EXISTS `call_events`;
DROP TABLE IF EXISTS `call_sessions`;

-- ============================================================
-- TABLE: call_sessions
-- Quản lý phiên gọi và trạng thái cuộc gọi.
-- ============================================================

CREATE TABLE `call_sessions` (

    `call_session_id` bigint NOT NULL AUTO_INCREMENT,

    `booking_id` bigint NOT NULL,

    `caller_id` bigint NOT NULL,

    `receiver_id` bigint NOT NULL,

    `call_type` varchar(20)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        NOT NULL DEFAULT 'AUDIO',

    `status` varchar(30)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        NOT NULL DEFAULT 'RINGING',

    `started_at` datetime(6) NOT NULL,

    `ring_expires_at` datetime(6) NOT NULL,

    `accepted_at` datetime(6) DEFAULT NULL,

    `ended_at` datetime(6) DEFAULT NULL,

    `ended_by_id` bigint DEFAULT NULL,

    `duration_seconds` bigint DEFAULT NULL,

    `created_at` datetime(6) NOT NULL,

    `updated_at` datetime(6) NOT NULL,

    `version` bigint NOT NULL DEFAULT '0',

    -- Mỗi đơn dịch vụ chỉ được có một cuộc gọi
    -- đang đổ chuông hoặc đang diễn ra.

    `active_booking_id` bigint
        GENERATED ALWAYS AS (
            CASE
                WHEN `status` IN ('RINGING', 'ACCEPTED')
                THEN `booking_id`
                ELSE NULL
            END
        ) STORED,

    `caller_socket_session_id` varchar(128)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    `receiver_socket_session_id` varchar(128)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    -- ========================================================
    -- PRIMARY KEY
    -- ========================================================

    PRIMARY KEY (`call_session_id`),

    -- ========================================================
    -- UNIQUE KEY
    -- ========================================================

    UNIQUE KEY `uk_call_session_active_booking`
        (`active_booking_id`),

    -- ========================================================
    -- INDEXES
    -- ========================================================

    KEY `idx_call_session_created_at`
        (`created_at`),

    KEY `idx_call_booking`
        (`booking_id`),

    KEY `idx_call_caller`
        (`caller_id`),

    KEY `idx_call_receiver`
        (`receiver_id`),

    KEY `idx_call_status`
        (`status`),

    KEY `idx_call_ring_expires`
        (`ring_expires_at`),

    KEY `idx_call_booking_created`
        (`booking_id`, `created_at`),

    KEY `idx_call_arrival_evidence`
        (
            `booking_id`,
            `caller_id`,
            `receiver_id`,
            `started_at`
        ),

    -- ========================================================
    -- CHECK CONSTRAINTS
    -- ========================================================

    CONSTRAINT `chk_call_session_accepted_time`
        CHECK (
            `status` <> 'ACCEPTED'
            OR `accepted_at` IS NOT NULL
        ),

    CONSTRAINT `chk_call_session_duration`
        CHECK (
            `duration_seconds` IS NULL
            OR `duration_seconds` >= 0
        ),

    CONSTRAINT `chk_call_session_ended_time`
        CHECK (
            `status` NOT IN (
                'REJECTED',
                'MISSED',
                'CANCELLED',
                'ENDED'
            )
            OR `ended_at` IS NOT NULL
        ),

    CONSTRAINT `chk_call_session_participants`
        CHECK (
            `caller_id` <> `receiver_id`
        ),

    CONSTRAINT `chk_call_session_status`
        CHECK (
            `status` IN (
                'RINGING',
                'ACCEPTED',
                'REJECTED',
                'MISSED',
                'CANCELLED',
                'ENDED'
            )
        ),

    CONSTRAINT `chk_call_session_type`
        CHECK (
            `call_type` IN (
                'AUDIO',
                'VIDEO'
            )
        )

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE: call_events
-- Lưu lịch sử sự kiện và thay đổi trạng thái cuộc gọi.
-- ============================================================

CREATE TABLE `call_events` (

    `call_event_id` bigint NOT NULL AUTO_INCREMENT,

    `call_session_id` bigint NOT NULL,

    `booking_id` bigint NOT NULL,

    `actor_user_id` bigint DEFAULT NULL,

    `target_user_id` bigint DEFAULT NULL,

    `event_type` varchar(40)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        NOT NULL,

    `from_status` varchar(30)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    `to_status` varchar(30)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        NOT NULL,

    `message` varchar(255)
        CHARACTER SET utf8mb4
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    `metadata` json DEFAULT NULL,

    `created_at` datetime(6) NOT NULL,

    -- ========================================================
    -- PRIMARY KEY
    -- ========================================================

    PRIMARY KEY (`call_event_id`),

    -- ========================================================
    -- INDEXES
    -- ========================================================

    KEY `idx_call_event_session`
        (`call_session_id`),

    KEY `idx_call_event_booking`
        (`booking_id`),

    KEY `idx_call_event_actor`
        (`actor_user_id`),

    KEY `idx_call_event_type`
        (`event_type`),

    KEY `idx_call_event_created_at`
        (`created_at`),

    -- ========================================================
    -- FOREIGN KEY
    -- ========================================================

    CONSTRAINT `fk_call_event_session`
        FOREIGN KEY (`call_session_id`)
        REFERENCES `call_sessions` (`call_session_id`)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    -- ========================================================
    -- CHECK CONSTRAINTS
    -- ========================================================

    CONSTRAINT `chk_call_event_from_status`
        CHECK (
            `from_status` IS NULL
            OR `from_status` IN (
                'RINGING',
                'ACCEPTED',
                'REJECTED',
                'MISSED',
                'CANCELLED',
                'ENDED'
            )
        ),

    CONSTRAINT `chk_call_event_to_status`
        CHECK (
            `to_status` IN (
                'RINGING',
                'ACCEPTED',
                'REJECTED',
                'MISSED',
                'CANCELLED',
                'ENDED'
            )
        ),

    CONSTRAINT `chk_call_event_type`
        CHECK (
            `event_type` IN (
                'CALL_CREATED',
                'CALL_ACCEPTED',
                'CALL_REJECTED',
                'CALL_MISSED',
                'CALL_CANCELLED',
                'CALL_ENDED'
            )
        )

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- VIEW: v_call_history
-- Hiển thị lịch sử cuộc gọi và trạng thái tiếng Việt.
--
-- SQL SECURITY INVOKER giúp tránh phụ thuộc vào tài khoản
-- DEFINER root@localhost của môi trường phát triển.
-- ============================================================

CREATE ALGORITHM=UNDEFINED
SQL SECURITY INVOKER
VIEW `v_call_history` AS

SELECT

    `cs`.`call_session_id` AS `call_session_id`,

    `cs`.`booking_id` AS `booking_id`,

    `cs`.`caller_id` AS `caller_id`,

    `cs`.`receiver_id` AS `receiver_id`,

    `cs`.`call_type` AS `call_type`,

    `cs`.`status` AS `status`,

    `cs`.`started_at` AS `started_at`,

    `cs`.`ring_expires_at` AS `ring_expires_at`,

    `cs`.`accepted_at` AS `accepted_at`,

    `cs`.`ended_at` AS `ended_at`,

    `cs`.`ended_by_id` AS `ended_by_id`,

    `cs`.`duration_seconds` AS `duration_seconds`,

    `cs`.`created_at` AS `created_at`,

    `cs`.`updated_at` AS `updated_at`,

    CASE

        WHEN `cs`.`status` = 'RINGING'
            THEN 'Đang đổ chuông'

        WHEN `cs`.`status` = 'ACCEPTED'
            THEN 'Đang trong cuộc gọi'

        WHEN `cs`.`status` = 'REJECTED'
            THEN 'Đã từ chối'

        WHEN `cs`.`status` = 'MISSED'
            THEN 'Cuộc gọi nhỡ'

        WHEN `cs`.`status` = 'CANCELLED'
            THEN 'Người gọi đã hủy'

        WHEN `cs`.`status` = 'ENDED'
            THEN 'Đã kết thúc'

        ELSE `cs`.`status`

    END AS `status_display`

FROM `call_sessions` AS `cs`;


-- ============================================================
-- RESTORE FOREIGN KEY CHECKS
-- ============================================================

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;

-- ============================================================
-- END OF CALL DATABASE SCHEMA
-- ============================================================
