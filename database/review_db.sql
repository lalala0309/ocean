-- ============================================================
-- OCEAN PLATFORM
-- Database: review_db
-- Service: REVIEW-SERVICE
-- Description: Clean database schema
-- ============================================================

SET NAMES utf8mb4;

SET @OLD_TIME_ZONE = @@TIME_ZONE;
SET TIME_ZONE = '+00:00';

SET @OLD_FOREIGN_KEY_CHECKS = @@FOREIGN_KEY_CHECKS;
SET FOREIGN_KEY_CHECKS = 0;

-- ============================================================
-- DROP EXISTING TABLES
-- ============================================================

DROP TABLE IF EXISTS `review_ai_scores`;
DROP TABLE IF EXISTS `review_helpfuls`;
DROP TABLE IF EXISTS `review_images`;
DROP TABLE IF EXISTS `review_replies`;
DROP TABLE IF EXISTS `reviews`;

-- ============================================================
-- TABLE: reviews
-- ============================================================

CREATE TABLE `reviews` (

    `review_id` bigint NOT NULL AUTO_INCREMENT,
    `booking_id` bigint NOT NULL,
    `user_id` bigint NOT NULL,
    `provider_id` bigint NOT NULL,
    `service_id` bigint DEFAULT NULL,
    `rating` int NOT NULL,
    `comment` text,

    `status` enum(
        'PENDING',
        'VISIBLE',
        'HIDDEN',
        'BLOCKED'
    ) DEFAULT 'PENDING',

    `moderation_status` enum(
        'NOT_SCANNED',
        'SCANNING',
        'SAFE',
        'FLAGGED',
        'BLOCKED'
    ) DEFAULT 'NOT_SCANNED',

    `helpful_count` int DEFAULT '0',

    `created_at` datetime
        DEFAULT CURRENT_TIMESTAMP,

    `updated_at` datetime
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    `package_id` bigint DEFAULT NULL,

    PRIMARY KEY (`review_id`),

    UNIQUE KEY `uk_reviews_booking`
        (`booking_id`),

    KEY `idx_user`
        (`user_id`),

    KEY `idx_provider`
        (`provider_id`),

    KEY `idx_reviews_service_status_created`
        (`service_id`, `status`, `created_at`),

    KEY `idx_reviews_provider_status`
        (`provider_id`, `status`),

    KEY `idx_reviews_user_status_moderation`
        (`user_id`, `status`, `moderation_status`),

    CONSTRAINT `reviews_chk_1`
        CHECK (`rating` BETWEEN 1 AND 5)

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- ============================================================
-- TABLE: review_ai_scores
-- ============================================================

CREATE TABLE `review_ai_scores` (

    `score_id` bigint NOT NULL AUTO_INCREMENT,
    `review_id` bigint NOT NULL,

    `toxicity_score` decimal(5,4) DEFAULT '0.0000',
    `spam_score` decimal(5,4) DEFAULT '0.0000',
    `hate_speech_score` decimal(5,4) DEFAULT '0.0000',
    `violence_score` decimal(5,4) DEFAULT '0.0000',
    `adult_content_score` decimal(5,4) DEFAULT '0.0000',
    `gore_score` decimal(5,4) DEFAULT '0.0000',
    `confidence_score` decimal(5,4) DEFAULT '0.0000',

    `is_safe` tinyint(1) DEFAULT '1',

    `ai_decision` enum(
        'SAFE',
        'FLAGGED',
        'BLOCKED',
        'REVIEW_REQUIRED'
    ) DEFAULT 'SAFE',

    `moderation_log_id` bigint DEFAULT NULL,

    `scanned_at` datetime DEFAULT NULL,

    `created_at` datetime
        DEFAULT CURRENT_TIMESTAMP,

    `blood_score` decimal(5,4) DEFAULT NULL,
    `dead_body_score` decimal(5,4) DEFAULT NULL,
    `horror_score` decimal(5,4) DEFAULT NULL,
    `weapon_score` decimal(5,4) DEFAULT NULL,

    PRIMARY KEY (`score_id`),

    UNIQUE KEY `review_id`
        (`review_id`),

    CONSTRAINT `review_ai_scores_ibfk_1`
        FOREIGN KEY (`review_id`)
        REFERENCES `reviews` (`review_id`)
        ON DELETE CASCADE

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- ============================================================
-- TABLE: review_helpfuls
-- ============================================================

CREATE TABLE `review_helpfuls` (

    `helpful_id` bigint NOT NULL AUTO_INCREMENT,
    `created_at` datetime(6) DEFAULT NULL,
    `user_id` bigint NOT NULL,
    `review_id` bigint NOT NULL,

    PRIMARY KEY (`helpful_id`),

    UNIQUE KEY `UKd88hp387ee89e1dko4epab2hk`
        (`review_id`, `user_id`),

    CONSTRAINT `FKi50erecn5euld6q35tjbk5p5v`
        FOREIGN KEY (`review_id`)
        REFERENCES `reviews` (`review_id`)

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- ============================================================
-- TABLE: review_images
-- ============================================================

CREATE TABLE `review_images` (

    `image_id` bigint NOT NULL AUTO_INCREMENT,
    `review_id` bigint NOT NULL,
    `image_url` varchar(1000) NOT NULL,

    `moderation_status` enum(
        'NOT_SCANNED',
        'SCANNING',
        'SAFE',
        'FLAGGED',
        'BLOCKED'
    ) DEFAULT 'NOT_SCANNED',

    `display_order` int DEFAULT '0',

    `created_at` datetime
        DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (`image_id`),

    KEY `idx_review`
        (`review_id`),

    CONSTRAINT `review_images_ibfk_1`
        FOREIGN KEY (`review_id`)
        REFERENCES `reviews` (`review_id`)
        ON DELETE CASCADE

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- ============================================================
-- TABLE: review_replies
-- ============================================================

CREATE TABLE `review_replies` (

    `reply_id` bigint NOT NULL AUTO_INCREMENT,
    `review_id` bigint NOT NULL,
    `provider_id` bigint NOT NULL,
    `reply_content` text NOT NULL,

    `moderation_status` enum(
        'NOT_SCANNED',
        'SCANNING',
        'SAFE',
        'FLAGGED',
        'BLOCKED'
    ) DEFAULT 'NOT_SCANNED',

    `created_at` datetime
        DEFAULT CURRENT_TIMESTAMP,

    `updated_at` datetime
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    PRIMARY KEY (`reply_id`),

    UNIQUE KEY `review_id`
        (`review_id`),

    CONSTRAINT `review_replies_ibfk_1`
        FOREIGN KEY (`review_id`)
        REFERENCES `reviews` (`review_id`)
        ON DELETE CASCADE

) ENGINE=InnoDB
  AUTO_INCREMENT=1
  DEFAULT CHARSET=utf8mb4
  COLLATE=utf8mb4_0900_ai_ci;


-- ============================================================
-- RESTORE SESSION SETTINGS
-- ============================================================

SET FOREIGN_KEY_CHECKS = @OLD_FOREIGN_KEY_CHECKS;
SET TIME_ZONE = @OLD_TIME_ZONE;

-- ============================================================
-- END OF REVIEW DATABASE SCHEMA
-- ============================================================
