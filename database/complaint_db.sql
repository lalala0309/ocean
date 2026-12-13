-- Ocean Platform | complaint_db | clean schema
-- Import into an empty complaint_db. No data or DROP statements.
USE `complaint_db`;
SET NAMES utf8mb4;

CREATE TABLE `complaints` (
  `complaint_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `customer_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `complaint_type` enum('FRAUD','BAD_SERVICE','NO_SHOW','OVERCHARGE','HARASSMENT','SCAM','OTHER') NOT NULL,
  `title` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `status` enum('PENDING','UNDER_REVIEW','WAITING_PROVIDER_RESPONSE','RESOLVED','REJECTED','CLOSED') DEFAULT 'PENDING',
  `priority` enum('LOW','MEDIUM','HIGH','URGENT') DEFAULT 'MEDIUM',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `resolved_at` datetime DEFAULT NULL,
  `employee_id` bigint DEFAULT NULL,
  `staff_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`complaint_id`),
  KEY `idx_cmp_booking` (`booking_id`),
  KEY `idx_cmp_customer_created` (`customer_id`,`created_at`),
  KEY `idx_cmp_provider_status_created` (`provider_id`,`status`,`created_at`),
  KEY `idx_cmp_staff_status_created` (`staff_user_id`,`status`,`created_at`),
  KEY `idx_cmp_status_created` (`status`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `admin_decisions` (
  `decision_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `admin_id` bigint NOT NULL,
  `decision` enum('APPROVED_COMPLAINT','REJECTED_COMPLAINT','REFUND_CUSTOMER','PENALIZE_PROVIDER','NO_VIOLATION') NOT NULL,
  `decision_note` text,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`decision_id`),
  KEY `complaint_id` (`complaint_id`),
  CONSTRAINT `admin_decisions_ibfk_1` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_evidences` (
  `evidence_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `evidence_type` enum('IMAGE','VIDEO','DOCUMENT') NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `uploaded_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`evidence_id`),
  KEY `complaint_id` (`complaint_id`),
  CONSTRAINT `complaint_evidences_ibfk_1` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_penalties` (
  `penalty_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `penalty_type` enum('WARNING','TEMPORARY_SUSPENSION','PERMANENT_BAN','FINE','LIMIT_SERVICE') NOT NULL,
  `penalty_reason` text NOT NULL,
  `penalty_score` int DEFAULT '0',
  `start_date` datetime DEFAULT NULL,
  `end_date` datetime DEFAULT NULL,
  `created_by` bigint NOT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`penalty_id`),
  KEY `complaint_id` (`complaint_id`),
  CONSTRAINT `complaint_penalties_ibfk_1` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_provider_reports` (
  `report_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `employee_id` bigint DEFAULT NULL,
  `provider_id` bigint NOT NULL,
  `report_content` text NOT NULL,
  `reported_by` bigint NOT NULL,
  `reporter_role` enum('CUSTOMER','PROVIDER','STAFF') NOT NULL,
  `staff_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`report_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_responses` (
  `response_id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `message` text NOT NULL,
  `responder_id` bigint NOT NULL,
  `responder_role` varchar(255) NOT NULL,
  `complaint_id` bigint NOT NULL,
  PRIMARY KEY (`response_id`),
  KEY `FKfsqx5oj2onbwnpqlr8xg58wlq` (`complaint_id`),
  CONSTRAINT `FKfsqx5oj2onbwnpqlr8xg58wlq` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_reply_evidences` (
  `evidence_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `evidence_type` enum('DOCUMENT','IMAGE','VIDEO') NOT NULL,
  `file_url` text NOT NULL,
  `uploaded_at` datetime(6) DEFAULT NULL,
  `response_id` bigint NOT NULL,
  PRIMARY KEY (`evidence_id`),
  KEY `FKqrdi9dfm4vymf7t6a1rec5kny` (`response_id`),
  CONSTRAINT `FKqrdi9dfm4vymf7t6a1rec5kny` FOREIGN KEY (`response_id`) REFERENCES `complaint_responses` (`response_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_report_evidences` (
  `report_evidence_id` bigint NOT NULL AUTO_INCREMENT,
  `evidence_type` enum('DOCUMENT','IMAGE','VIDEO') NOT NULL,
  `file_url` varchar(500) NOT NULL,
  `report_id` bigint NOT NULL,
  `uploaded_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`report_evidence_id`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE `complaint_status_histories` (
  `history_id` bigint NOT NULL AUTO_INCREMENT,
  `complaint_id` bigint NOT NULL,
  `old_status` enum('PENDING','UNDER_REVIEW','WAITING_PROVIDER_RESPONSE','RESOLVED','REJECTED','CLOSED') DEFAULT NULL,
  `new_status` enum('PENDING','UNDER_REVIEW','WAITING_PROVIDER_RESPONSE','RESOLVED','REJECTED','CLOSED') NOT NULL,
  `changed_by` bigint NOT NULL,
  `note` text,
  `changed_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`history_id`),
  KEY `complaint_id` (`complaint_id`),
  CONSTRAINT `complaint_status_histories_ibfk_1` FOREIGN KEY (`complaint_id`) REFERENCES `complaints` (`complaint_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Derived from ComplaintNotificationOutbox.java and supplied index script.
CREATE TABLE `complaint_notification_outbox` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `event_id` varchar(150) NOT NULL,
  `recipient_user_id` bigint NOT NULL,
  `event_type` varchar(100) NOT NULL,
  `reference_type` varchar(50) NOT NULL,
  `reference_id` varchar(100) NOT NULL,
  `payload` longtext NOT NULL,
  `status` varchar(20) NOT NULL,
  `retry_count` int NOT NULL,
  `next_retry_at` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `claimed_at` datetime(6) DEFAULT NULL,
  `last_error` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_cno_event_id` (`event_id`),
  KEY `idx_cno_status_retry_created` (`status`,`next_retry_at`,`created_at`),
  KEY `idx_cno_status_claimed` (`status`,`claimed_at`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
