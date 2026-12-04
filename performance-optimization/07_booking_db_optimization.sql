-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: booking_db
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `booking_arrivals`
--

DROP TABLE IF EXISTS `booking_arrivals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_arrivals` (
  `arrival_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `reported_by_user_id` bigint NOT NULL,
  `reported_at` datetime(6) NOT NULL,
  `reported_latitude` decimal(10,7) NOT NULL,
  `reported_longitude` decimal(10,7) NOT NULL,
  `distance_meters` decimal(10,2) NOT NULL,
  `gps_accuracy_meters` decimal(10,2) DEFAULT NULL,
  `gps_updated_at` datetime(6) NOT NULL,
  `waiting_deadline` datetime(6) NOT NULL,
  `customer_met_confirmed` tinyint(1) NOT NULL DEFAULT '0',
  `customer_met_confirmed_at` datetime(6) DEFAULT NULL,
  `staff_reported_not_met` tinyint(1) NOT NULL DEFAULT '0',
  `staff_reported_not_met_at` datetime(6) DEFAULT NULL,
  `service_started_at` datetime(6) DEFAULT NULL,
  `no_show_result` varchar(80) DEFAULT NULL,
  `no_show_processed_at` datetime(6) DEFAULT NULL,
  `customer_cancel_reported` tinyint(1) NOT NULL DEFAULT '0',
  `customer_cancel_reported_at` datetime(6) DEFAULT NULL,
  `customer_cancel_reported_by` bigint DEFAULT NULL,
  `customer_cancel_confirmed` tinyint(1) NOT NULL DEFAULT '0',
  `customer_cancel_confirmed_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`arrival_id`),
  UNIQUE KEY `uk_booking_arrivals_booking_id` (`booking_id`),
  KEY `idx_booking_arrivals_deadline` (`waiting_deadline`,`no_show_processed_at`),
  CONSTRAINT `fk_booking_arrivals_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_assignments`
--

DROP TABLE IF EXISTS `booking_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_assignments` (
  `assignment_id` bigint NOT NULL AUTO_INCREMENT,
  `assigned_at` datetime(6) DEFAULT NULL,
  `employee_id` bigint NOT NULL,
  `staff_name` varchar(255) DEFAULT NULL,
  `staff_phone` varchar(255) DEFAULT NULL,
  `staff_user_id` bigint DEFAULT NULL,
  `status` varchar(255) NOT NULL,
  `booking_id` bigint NOT NULL,
  PRIMARY KEY (`assignment_id`),
  KEY `FKqbrslkfbj34hm4udrk1yg5uib` (`booking_id`),
  KEY `idx_assignments_employee_status` (`employee_id`,`status`),
  KEY `idx_assignments_staff_status_assigned` (`staff_user_id`,`status`,`assigned_at`),
  CONSTRAINT `FKqbrslkfbj34hm4udrk1yg5uib` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_cancellations`
--

DROP TABLE IF EXISTS `booking_cancellations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_cancellations` (
  `cancellation_id` bigint NOT NULL AUTO_INCREMENT,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `cancelled_by` varchar(255) NOT NULL,
  `reason` text NOT NULL,
  `booking_id` bigint NOT NULL,
  PRIMARY KEY (`cancellation_id`),
  UNIQUE KEY `UKcgnsja4g1nn2fdq6d6efx817v` (`booking_id`),
  CONSTRAINT `FKkv5apxsn243tesnsh87iihl32` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_notification_outbox`
--

DROP TABLE IF EXISTS `booking_notification_outbox`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_notification_outbox` (
  `outbox_id` bigint NOT NULL AUTO_INCREMENT,
  `event_id` varchar(36) COLLATE utf8mb4_unicode_ci NOT NULL,
  `dedup_key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `booking_id` bigint NOT NULL,
  `recipient_user_id` bigint NOT NULL,
  `event_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `occurred_at` datetime(6) NOT NULL,
  `available_at` datetime(6) NOT NULL,
  `payload` json DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `attempt_count` int NOT NULL DEFAULT '0',
  `next_retry_at` datetime(6) DEFAULT NULL,
  `locked_at` datetime(6) DEFAULT NULL,
  `processed_at` datetime(6) DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`outbox_id`),
  UNIQUE KEY `uk_booking_notification_outbox_event` (`event_id`),
  UNIQUE KEY `uk_booking_notification_outbox_dedup` (`dedup_key`),
  KEY `idx_booking_outbox_poll` (`status`,`available_at`,`next_retry_at`,`created_at`),
  KEY `idx_booking_outbox_booking` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3656 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_payout_outbox`
--

DROP TABLE IF EXISTS `booking_payout_outbox`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_payout_outbox` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `last_error` varchar(1000) DEFAULT NULL,
  `next_attempt_at` datetime(6) NOT NULL,
  `retry_count` int NOT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `status` varchar(20) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_booking_payout_outbox_booking_id` (`booking_id`),
  KEY `idx_booking_payout_outbox_due` (`status`,`next_attempt_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_proof_images`
--

DROP TABLE IF EXISTS `booking_proof_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_proof_images` (
  `proof_id` bigint NOT NULL AUTO_INCREMENT,
  `image_url` varchar(500) NOT NULL,
  `booking_id` bigint NOT NULL,
  PRIMARY KEY (`proof_id`),
  KEY `FKertvvcw4uc24bwkbbjj5d7q0h` (`booking_id`),
  CONSTRAINT `FKertvvcw4uc24bwkbbjj5d7q0h` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_refund_outbox`
--

DROP TABLE IF EXISTS `booking_refund_outbox`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_refund_outbox` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `customer_id` bigint NOT NULL,
  `reason` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'PENDING',
  `retry_count` int NOT NULL DEFAULT '0',
  `next_attempt_at` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `last_error` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `claim_token` varchar(36) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_booking_refund_outbox_booking_id` (`booking_id`),
  KEY `idx_booking_refund_outbox_due` (`status`,`next_attempt_at`)
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `booking_status_logs`
--

DROP TABLE IF EXISTS `booking_status_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_status_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `changed_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
  `changed_by` varchar(255) NOT NULL,
  `new_status` varchar(255) NOT NULL,
  `note` text,
  `old_status` varchar(255) DEFAULT NULL,
  `booking_id` bigint NOT NULL,
  PRIMARY KEY (`log_id`),
  KEY `FKmk8968q7b1dcf7nnm39qnd003` (`booking_id`),
  CONSTRAINT `FKmk8968q7b1dcf7nnm39qnd003` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=227 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `booking_id` bigint NOT NULL AUTO_INCREMENT,
  `base_price` decimal(38,2) NOT NULL,
  `completion_image_url` text,
  `created_at` datetime(6) DEFAULT NULL,
  `customer_id` bigint NOT NULL,
  `customer_location` point /*!80003 SRID 4326 */ DEFAULT NULL,
  `customer_name` varchar(255) DEFAULT NULL,
  `customer_phone` varchar(255) DEFAULT NULL,
  `duration_minutes` int DEFAULT NULL,
  `extra_fee` decimal(38,2) DEFAULT NULL,
  `note` text,
  `package_id` bigint DEFAULT NULL,
  `package_name` varchar(255) DEFAULT NULL,
  `payment_method` varchar(255) DEFAULT NULL,
  `payment_status` enum('EXPIRED','FAILED','PAID','PENDING_PAYMENT','REFUNDED','UNPAID') NOT NULL,
  `provider_id` bigint NOT NULL,
  `scheduled_time` datetime(6) NOT NULL,
  `service_category_name` varchar(255) DEFAULT NULL,
  `service_id` bigint NOT NULL,
  `service_name` varchar(255) NOT NULL,
  `status` enum('ARRIVAL_CONFIRMING','ARRIVED','ASSIGNED','BOOM','CANCELLED','COMPLETED','COMPLETION_CONFIRMING','CONFIRMED','IN_PROGRESS','ON_THE_WAY','PENDING','PENDING_PAYMENT','REJECTED','START_WORK_CONFIRMING') NOT NULL,
  `total_price` decimal(38,2) NOT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `reputation_action` varchar(50) DEFAULT NULL,
  `reputation_processed_at` datetime DEFAULT NULL,
  `discount_amount` decimal(15,2) DEFAULT NULL,
  `discount_scope` varchar(50) DEFAULT NULL,
  `discount_type` varchar(50) DEFAULT NULL,
  `discount_value` decimal(15,2) DEFAULT NULL,
  `final_price` decimal(15,2) NOT NULL,
  `has_discount` bit(1) NOT NULL,
  `address_note` varchar(500) DEFAULT NULL,
  `service_address` varchar(500) DEFAULT NULL,
  `terms_version` varchar(30) DEFAULT NULL,
  `terms_accepted_at` datetime(6) DEFAULT NULL,
  `booking_type` enum('INSTANT','SCHEDULED') DEFAULT NULL,
  `pending_at` datetime(6) DEFAULT NULL,
  `response_deadline` datetime(6) DEFAULT NULL,
  `cancellation_reason` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`booking_id`),
  KEY `idx_booking_pending_deadline` (`status`,`response_deadline`),
  KEY `idx_bookings_customer_status` (`customer_id`,`status`),
  KEY `idx_bookings_customer_type_status` (`customer_id`,`booking_type`,`status`),
  KEY `idx_bookings_customer_updated` (`customer_id`,`updated_at`,`booking_id`),
  KEY `idx_bookings_provider_status_completed` (`provider_id`,`status`,`completed_at`),
  KEY `idx_bookings_provider_type_status_scheduled` (`provider_id`,`booking_type`,`status`,`scheduled_time`),
  KEY `idx_bookings_provider_created` (`provider_id`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=66 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `provider_schedule_lock`
--

DROP TABLE IF EXISTS `provider_schedule_lock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_schedule_lock` (
  `provider_id` bigint NOT NULL,
  PRIMARY KEY (`provider_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping events for database 'booking_db'
--

--
-- Dumping routines for database 'booking_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01 12:18:21
