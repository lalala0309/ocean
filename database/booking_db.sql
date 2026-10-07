-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: booking_db
-- ------------------------------------------------------
-- Server version	8.0.45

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
  `created_at` datetime(6) DEFAULT NULL,
  `customer_cancel_confirmed` bit(1) NOT NULL,
  `customer_cancel_confirmed_at` datetime(6) DEFAULT NULL,
  `customer_cancel_reported` bit(1) NOT NULL,
  `customer_cancel_reported_at` datetime(6) DEFAULT NULL,
  `customer_cancel_reported_by` bigint DEFAULT NULL,
  `customer_met_confirmed` bit(1) NOT NULL,
  `customer_met_confirmed_at` datetime(6) DEFAULT NULL,
  `distance_meters` decimal(10,2) NOT NULL,
  `gps_accuracy_meters` decimal(10,2) DEFAULT NULL,
  `gps_updated_at` datetime(6) NOT NULL,
  `no_show_processed_at` datetime(6) DEFAULT NULL,
  `no_show_result` enum('CUSTOMER_CONTACTED_BUT_NOT_PRESENT','CUSTOMER_UNREACHABLE') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reported_at` datetime(6) NOT NULL,
  `reported_by_user_id` bigint NOT NULL,
  `reported_latitude` decimal(10,7) NOT NULL,
  `reported_longitude` decimal(10,7) NOT NULL,
  `service_started_at` datetime(6) DEFAULT NULL,
  `staff_reported_not_met` bit(1) NOT NULL,
  `staff_reported_not_met_at` datetime(6) DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  `waiting_deadline` datetime(6) NOT NULL,
  `booking_id` bigint NOT NULL,
  PRIMARY KEY (`arrival_id`),
  UNIQUE KEY `UKtmiivik4g393b7d4okrgtdjyx` (`booking_id`),
  CONSTRAINT `FK902749149pn8jxjuo1unk1gsy` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_arrivals`
--

LOCK TABLES `booking_arrivals` WRITE;
/*!40000 ALTER TABLE `booking_arrivals` DISABLE KEYS */;
INSERT INTO `booking_arrivals` VALUES (1,NULL,_binary '\0',NULL,_binary '\0',NULL,NULL,_binary '','2026-07-24 23:34:43.561454',1.90,85.00,'2026-07-24 23:34:13.285435',NULL,NULL,'2026-07-24 23:34:15.084606',5,10.0342044,105.7727393,'2026-07-24 23:34:53.173382',_binary '\0',NULL,NULL,'2026-07-24 23:39:15.084606',1),(2,NULL,_binary '\0',NULL,_binary '\0',NULL,NULL,_binary '','2026-07-25 15:51:39.458613',2.26,99.00,'2026-07-25 15:48:13.314146',NULL,NULL,'2026-07-25 15:48:17.709737',7,10.0365282,105.7772076,'2026-07-25 15:51:45.542570',_binary '\0',NULL,NULL,'2026-07-25 15:53:17.709737',2);
/*!40000 ALTER TABLE `booking_arrivals` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_assignments`
--

DROP TABLE IF EXISTS `booking_assignments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_assignments` (
  `assignment_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `employee_id` bigint NOT NULL,
  `assigned_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `staff_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `staff_phone` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `staff_user_id` bigint DEFAULT NULL,
  PRIMARY KEY (`assignment_id`),
  KEY `fk_assignment_booking` (`booking_id`),
  CONSTRAINT `fk_assignment_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_assignments`
--

LOCK TABLES `booking_assignments` WRITE;
/*!40000 ALTER TABLE `booking_assignments` DISABLE KEYS */;
INSERT INTO `booking_assignments` VALUES (1,2,1,'2026-07-25 08:40:06','ASSIGNED','Nguyễn Thị Nữ ','098477744',7),(2,7,1,'2026-07-28 18:36:06','ASSIGNED','Nguyễn Thị Nữ ','098477744',7);
/*!40000 ALTER TABLE `booking_assignments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_cancellations`
--

DROP TABLE IF EXISTS `booking_cancellations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_cancellations` (
  `cancellation_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `cancelled_by` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `cancelled_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`cancellation_id`),
  UNIQUE KEY `booking_id` (`booking_id`),
  CONSTRAINT `fk_cancellation_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_cancellations`
--

LOCK TABLES `booking_cancellations` WRITE;
/*!40000 ALTER TABLE `booking_cancellations` DISABLE KEYS */;
/*!40000 ALTER TABLE `booking_cancellations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_proof_images`
--

DROP TABLE IF EXISTS `booking_proof_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_proof_images` (
  `proof_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `image_url` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`proof_id`),
  KEY `fk_proof_booking` (`booking_id`),
  CONSTRAINT `fk_proof_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_proof_images`
--

LOCK TABLES `booking_proof_images` WRITE;
/*!40000 ALTER TABLE `booking_proof_images` DISABLE KEYS */;
INSERT INTO `booking_proof_images` VALUES (1,1,'/uploads/booking-proofs/1_null_1_eee43118-d297-46ad-81f1-21a7d65137ee.jpg','2026-07-24 16:35:05'),(2,2,'/uploads/booking-proofs/2_7_1_7b58682f-9f8f-4022-9d43-2c46cb884e72.jpg','2026-07-25 08:52:13');
/*!40000 ALTER TABLE `booking_proof_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `booking_status_logs`
--

DROP TABLE IF EXISTS `booking_status_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `booking_status_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `old_status` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `changed_by` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `changed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `fk_status_log_booking` (`booking_id`),
  CONSTRAINT `fk_status_log_booking` FOREIGN KEY (`booking_id`) REFERENCES `bookings` (`booking_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_status_logs`
--

LOCK TABLES `booking_status_logs` WRITE;
/*!40000 ALTER TABLE `booking_status_logs` DISABLE KEYS */;
INSERT INTO `booking_status_logs` VALUES (1,1,'ON_THE_WAY','ARRIVAL_CONFIRMING','USER:5','Báo đã đến hợp lệ. Khoảng cách: 1.904080359036392 m, độ chính xác GPS: 85.0 m','2026-07-24 16:34:15'),(2,1,'ARRIVAL_CONFIRMING','ARRIVAL_CONFIRMING','CUSTOMER:6','Khách hàng xác nhận đã gặp người thực hiện','2026-07-24 16:34:43'),(3,1,'ARRIVAL_CONFIRMING','ARRIVED','USER:5','Khách đã xác nhận gặp, người thực hiện xác nhận bắt đầu dịch vụ','2026-07-24 16:34:53'),(4,1,'ARRIVED','IN_PROGRESS','USER:5','Bắt đầu thực hiện dịch vụ','2026-07-24 16:34:53'),(5,2,'ON_THE_WAY','ARRIVAL_CONFIRMING','USER:7','Báo đã đến hợp lệ. Khoảng cách: 2.2616814432258074 m, độ chính xác GPS: 99.0 m','2026-07-25 08:48:17'),(6,2,'ARRIVAL_CONFIRMING','ARRIVAL_CONFIRMING','CUSTOMER:6','Khách hàng xác nhận đã gặp người thực hiện','2026-07-25 08:51:39'),(7,2,'ARRIVAL_CONFIRMING','ARRIVED','USER:7','Khách đã xác nhận gặp, người thực hiện xác nhận bắt đầu dịch vụ','2026-07-25 08:51:45'),(8,2,'ARRIVED','IN_PROGRESS','USER:7','Bắt đầu thực hiện dịch vụ','2026-07-25 08:51:45');
/*!40000 ALTER TABLE `booking_status_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `booking_id` bigint NOT NULL AUTO_INCREMENT,
  `customer_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `service_id` bigint NOT NULL,
  `package_id` bigint DEFAULT NULL,
  `service_name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `package_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `scheduled_time` datetime NOT NULL,
  `note` text COLLATE utf8mb4_unicode_ci,
  `base_price` decimal(38,2) NOT NULL,
  `extra_fee` decimal(38,2) DEFAULT NULL,
  `total_price` decimal(38,2) NOT NULL,
  `status` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `payment_status` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'UNPAID',
  `customer_location` point NOT NULL /*!80003 SRID 4326 */,
  `payment_method` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `service_category_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `duration_minutes` int DEFAULT NULL,
  `customer_name` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_phone` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `completion_image_url` text COLLATE utf8mb4_unicode_ci,
  `completed_at` datetime(6) DEFAULT NULL,
  `reputation_action` enum('ARRIVAL_CANCEL_PENALTY','BOOM_PENALTY','COMPLETED_REWARD') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reputation_processed_at` datetime(6) DEFAULT NULL,
  `discount_amount` decimal(15,2) DEFAULT NULL,
  `discount_scope` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_type` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `discount_value` decimal(15,2) DEFAULT NULL,
  `final_price` decimal(15,2) NOT NULL,
  `has_discount` bit(1) NOT NULL,
  PRIMARY KEY (`booking_id`),
  KEY `idx_customer` (`customer_id`),
  KEY `idx_provider` (`provider_id`),
  KEY `idx_service` (`service_id`),
  KEY `idx_status` (`status`),
  KEY `idx_schedule` (`scheduled_time`)
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (1,6,4,8,10,'Dọn dẹp nhà cửa trọn gói','Cơ bản ','2026-07-24 16:28:56','',400000.00,0.00,400000.00,'COMPLETED','2026-07-24 23:28:56.999451','2026-07-24 23:35:39.500562','UNPAID',_binary '\�\0\0\0\0\0�EehtqZ@z��X�$@','CASH','Dọn dẹp nhà cửa',240,'Nguyễn Trần Lê A ','094988494','/uploads/booking-proofs/1_null_1_eee43118-d297-46ad-81f1-21a7d65137ee.jpg','2026-07-24 23:35:39.429587','COMPLETED_REWARD','2026-07-24 23:35:39.497992',0.00,NULL,NULL,0.00,400000.00,_binary '\0'),(2,6,3,5,3,'Hỗ trợ vệ sinh cá nhân','Hỗ trợ vệ sinh cá nhân cơ bản','2026-07-25 08:39:16','',50000.00,0.00,50000.00,'COMPLETED','2026-07-25 15:39:16.121141','2026-07-25 16:12:50.819678','UNPAID',_binary '\�\0\0\0\0\0,�뇽qZ@��\�$@','CASH','Hỗ trợ vệ sinh cá nhân',60,'Nguyễn Trần Lê A ','094988494','/uploads/booking-proofs/2_7_1_7b58682f-9f8f-4022-9d43-2c46cb884e72.jpg','2026-07-25 16:12:50.691782','COMPLETED_REWARD','2026-07-25 16:12:50.801631',0.00,NULL,NULL,0.00,50000.00,_binary '\0'),(3,6,2,3,1,'Make up phong cách châu âu tại nhà','Gói cơ bản ','2026-07-25 10:24:18','',100000.00,0.00,90000.00,'REJECTED','2026-07-25 17:24:18.170710','2026-07-29 01:32:05.699532','UNPAID',_binary '\�\0\0\0\0\0,�뇽qZ@��\�$@','CASH','Makeup ',60,'Nguyễn Trần Lê A ','094988494',NULL,NULL,NULL,NULL,10000.00,'SERVICE','FIXED',10000.00,90000.00,_binary ''),(4,6,4,7,9,'Dọn dẹp căn hộ theo giờ','Cơ bản','2026-07-26 18:14:00','',2000.00,0.00,1700.00,'PENDING','2026-07-27 01:14:01.456824','2026-07-27 01:29:09.607244','EXPIRED',_binary '\�\0\0\0\0\0\�2ı.>Z@�\�ǘ��$@','SEPAY','Dọn dẹp nhà cửa',120,'Nguyễn Trần Lê Huỳnh','094988494',NULL,NULL,NULL,NULL,300.00,'SERVICE','PERCENT',15.00,1700.00,_binary ''),(5,6,4,7,9,'Dọn dẹp căn hộ theo giờ','Cơ bản','2026-07-26 18:19:49','',2000.00,0.00,2000.00,'PENDING','2026-07-27 01:19:49.425518','2026-07-27 01:19:49.425518','UNPAID',_binary '\�\0\0\0\0\02V��WOZ@d�6��j%@','CASH','Dọn dẹp nhà cửa',120,'Nguyễn Trần Lê Huỳnh','094988494',NULL,NULL,NULL,NULL,0.00,NULL,NULL,0.00,2000.00,_binary '\0'),(6,6,4,7,9,'Dọn dẹp căn hộ theo giờ','Cơ bản','2026-07-26 18:20:07','',2000.00,0.00,2000.00,'PENDING','2026-07-27 01:20:07.284175','2026-07-27 01:35:09.815324','EXPIRED',_binary '\�\0\0\0\0\02V��WOZ@d�6��j%@','SEPAY','Dọn dẹp nhà cửa',120,'Nguyễn Trần Lê Huỳnh','094988494',NULL,NULL,NULL,NULL,0.00,NULL,NULL,0.00,2000.00,_binary '\0'),(7,6,3,4,5,'Phục hồi chức năng sau phẫu thuật','Phục hồi chức năng cơ bản','2026-07-28 18:35:50','',100000.00,0.00,100000.00,'ON_THE_WAY','2026-07-29 01:35:49.974720','2026-07-29 01:36:06.411582','UNPAID',_binary '\�\0\0\0\0\0\�\'�\�ZOZ@d�6��j%@','CASH','Phục hồi chức năng ',60,'Nguyễn Trần Lê Huỳnh','094988494',NULL,NULL,NULL,NULL,0.00,NULL,NULL,0.00,100000.00,_binary '\0');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-23 20:44:45
