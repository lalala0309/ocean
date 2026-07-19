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
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_assignments`
--

LOCK TABLES `booking_assignments` WRITE;
/*!40000 ALTER TABLE `booking_assignments` DISABLE KEYS */;
INSERT INTO `booking_assignments` VALUES (1,6,1,'2026-06-23 10:18:19','ASSIGNED','hihi','09876543211',16),(2,3,1,'2026-06-24 18:43:17','ASSIGNED','hihi','09876543211',16),(3,8,1,'2026-06-29 20:16:38','ASSIGNED','hihi','09876543211',16),(4,9,1,'2026-07-06 22:44:43','ASSIGNED','hihi','09876543211',16),(5,13,1,'2026-07-07 18:55:02','ASSIGNED','hihi','09876543211',16),(6,14,1,'2026-07-07 20:45:19','ASSIGNED','hihi','09876543211',16),(7,15,1,'2026-07-11 21:08:36','ASSIGNED','hihi','09876543211',16),(8,16,1,'2026-07-11 22:00:37','ASSIGNED','hihi','09876543211',16),(9,17,1,'2026-07-12 13:48:31','ASSIGNED','hihi','09876543211',16);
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
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_proof_images`
--

LOCK TABLES `booking_proof_images` WRITE;
/*!40000 ALTER TABLE `booking_proof_images` DISABLE KEYS */;
INSERT INTO `booking_proof_images` VALUES (1,6,'/uploads/booking-proofs/ea71bea7-2591-4da4-a65e-aa9915d1d9da.jpg','2026-06-24 11:21:27'),(2,4,'/uploads/booking-proofs/4_null_1_0dd1a213-f2ac-4681-8fe6-300f75f93d77.jpg','2026-06-24 19:03:41'),(3,3,'/uploads/booking-proofs/3_16_1_317d43b0-ce81-4145-9dae-11776c63d9be.png','2026-06-24 19:03:47'),(4,3,'/uploads/booking-proofs/3_16_2_7ca95ff8-ca0e-4ed2-b294-aaaed5b1666a.jpg','2026-06-24 19:03:47'),(5,3,'/uploads/booking-proofs/3_16_3_5906306a-3e55-42dc-8a51-11efbe2b34aa.jpg','2026-06-24 19:03:47'),(6,8,'/uploads/booking-proofs/8_16_1_16549b75-aae5-4d83-9b03-7c866ef902ea.png','2026-06-29 20:17:46'),(7,9,'/uploads/booking-proofs/9_16_1_9c349b14-43b4-41e4-8972-bf7704d07765.jpg','2026-07-06 22:46:24'),(8,9,'/uploads/booking-proofs/9_16_2_bf82165d-1569-4a09-b5dd-1048c9321d2c.jpg','2026-07-06 22:46:24'),(9,10,'/uploads/booking-proofs/10_null_1_d6a639fa-c69a-44d9-979f-a9964341d61d.png','2026-07-07 01:16:00'),(10,13,'/uploads/booking-proofs/13_16_1_77573c20-f6e7-44a9-85ef-25f3f4ac574a.png','2026-07-07 19:22:54'),(11,14,'/uploads/booking-proofs/14_16_1_a3e7a31a-58d9-4388-a410-09dae4d91f60.png','2026-07-07 20:47:02'),(12,15,'/uploads/booking-proofs/15_16_1_4b612d9d-749e-4bbc-9c4f-5665bd545d6a.jpg','2026-07-11 21:11:00'),(13,16,'/uploads/booking-proofs/16_16_1_31293806-e015-48a0-8325-255a4d76718d.jpg','2026-07-11 22:01:09'),(14,11,'/uploads/booking-proofs/11_null_1_7f224621-43f0-472b-8040-2125ac105509.webp','2026-07-12 22:39:03');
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `booking_status_logs`
--

LOCK TABLES `booking_status_logs` WRITE;
/*!40000 ALTER TABLE `booking_status_logs` DISABLE KEYS */;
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
  PRIMARY KEY (`booking_id`),
  KEY `idx_customer` (`customer_id`),
  KEY `idx_provider` (`provider_id`),
  KEY `idx_service` (`service_id`),
  KEY `idx_status` (`status`),
  KEY `idx_schedule` (`scheduled_time`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (3,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-06-22 17:10:57','',40000.00,0.00,40000.00,'COMPLETED','2026-06-23 00:10:58.949500','2026-06-25 02:04:26.336707','UNPAID',_binary '\�\0\0\0\0\0,\�2uqZ@\�\�:��$@',NULL,NULL,NULL,NULL,NULL,'/uploads/booking-proofs/3_16_1_317d43b0-ce81-4145-9dae-11776c63d9be.png',NULL),(4,5,5,15,6,'Nail mắt mèo đỏ rực rỡ','Cơ bản','2026-06-22 17:50:14','',150000.00,0.00,150000.00,'COMPLETED','2026-06-23 00:50:15.785030','2026-06-25 02:04:13.165238','UNPAID',_binary '\�\0\0\0\0\0\�Wt/uqZ@g:1·$@','cod','Nail mắt mèo đỏ rực rỡ',60,'hihi','035299993','/uploads/booking-proofs/4_null_1_0dd1a213-f2ac-4681-8fe6-300f75f93d77.jpg',NULL),(5,5,4,12,1,'Nhuộm lông gấu trúc ','vip','2026-06-22 18:01:03','',1000000.00,0.00,1000000.00,'REJECTED','2026-06-23 01:01:02.734688','2026-06-23 15:09:40.481739','UNPAID',_binary '\�\0\0\0\0\0\�3�=uqZ@�\�>��$@','cod','Nhuộm lông gấu trúc ',80,'hihi','035299993',NULL,NULL),(6,5,4,12,1,'Nhuộm lông gấu trúc ','vip','2026-06-22 18:07:32','',1000000.00,0.00,1000000.00,'COMPLETED','2026-06-23 01:07:32.283961','2026-06-24 19:25:03.405897','UNPAID',_binary '\�\0\0\0\0\0\�3�=uqZ@�\�>��$@','cod','Nhuộm lông gấu trúc ',80,'hihi','035299993',NULL,NULL),(7,5,4,1,5,'Tắm thú cưng cơ bản','Cao cấp','2026-06-24 19:31:37','',50000.00,0.00,50000.00,'CANCELLED','2026-06-25 02:31:37.164087','2026-06-25 02:31:46.871048','UNPAID',_binary '\�\0\0\0\0\0��,2uqZ@Q)�҄$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993',NULL,NULL),(8,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-06-29 20:16:11','Bé mèo hơi nhát người',40000.00,0.00,40000.00,'COMPLETED','2026-06-30 03:16:11.262157','2026-06-30 03:18:11.172120','UNPAID',_binary '\�\0\0\0\0\0\�H\�\�tqZ@|c\�m�$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/8_16_1_16549b75-aae5-4d83-9b03-7c866ef902ea.png',NULL),(9,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-06 22:43:01','chải ông kỹ giúp mình',40000.00,0.00,40000.00,'COMPLETED','2026-07-07 05:43:00.773783','2026-07-07 05:46:57.889654','UNPAID',_binary '\�\0\0\0\0\0\���tqZ@ǀK؃$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/9_16_1_9c349b14-43b4-41e4-8972-bf7704d07765.jpg','2026-07-07 05:46:57.885954'),(10,5,5,15,6,'Nail mắt mèo đỏ rực rỡ','Cơ bản','2026-07-07 01:12:16','',150000.00,0.00,150000.00,'COMPLETED','2026-07-07 08:12:16.124839','2026-07-07 08:16:46.564395','UNPAID',_binary '\�\0\0\0\0\0\�\"� uqZ@ݫ�g�$@','cod','Nail mắt mèo đỏ rực rỡ',60,'hihi','035299993','/uploads/booking-proofs/10_null_1_d6a639fa-c69a-44d9-979f-a9964341d61d.png','2026-07-07 08:16:46.560208'),(11,5,5,15,6,'Nail mắt mèo đỏ rực rỡ','Cơ bản','2026-07-07 01:16:25','',150000.00,0.00,150000.00,'COMPLETED','2026-07-07 08:16:25.363367','2026-07-13 05:39:20.201918','UNPAID',_binary '\�\0\0\0\0\0\�\"� uqZ@ݫ�g�$@','cod','Nail mắt mèo đỏ rực rỡ',60,'hihi','035299993','/uploads/booking-proofs/11_null_1_7f224621-43f0-472b-8040-2125ac105509.webp','2026-07-13 05:39:20.198318'),(12,5,5,15,6,'Nail mắt mèo đỏ rực rỡ','Cơ bản','2026-07-07 18:49:46','',150000.00,0.00,150000.00,'CONFIRMED','2026-07-08 01:49:46.051263','2026-07-13 05:39:38.346575','UNPAID',_binary '\�\0\0\0\0\0ð\�\�tqZ@9_G�$@','cod','Nail mắt mèo đỏ rực rỡ',60,'hihi','035299993',NULL,NULL),(13,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-07 18:54:44','',40000.00,0.00,40000.00,'COMPLETED','2026-07-08 01:54:44.303606','2026-07-08 02:23:06.430488','UNPAID',_binary '\�\0\0\0\0\0ð\�\�tqZ@9_G�$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/13_16_1_77573c20-f6e7-44a9-85ef-25f3f4ac574a.png','2026-07-08 02:23:06.426908'),(14,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-07 20:44:57','',40000.00,0.00,40000.00,'COMPLETED','2026-07-08 03:44:57.236753','2026-07-08 03:47:12.958953','UNPAID',_binary '\�\0\0\0\0\0ð\�\�tqZ@9_G�$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/14_16_1_a3e7a31a-58d9-4388-a410-09dae4d91f60.png','2026-07-08 03:47:12.955693'),(15,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-11 21:07:59','',40000.00,0.00,40000.00,'COMPLETED','2026-07-12 04:07:59.528027','2026-07-12 04:11:13.847682','UNPAID',_binary '\�\0\0\0\0\0!O%ttqZ@�\����$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/15_16_1_4b612d9d-749e-4bbc-9c4f-5665bd545d6a.jpg','2026-07-12 04:11:13.842599'),(16,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-11 21:08:51','',40000.00,0.00,40000.00,'COMPLETED','2026-07-12 04:08:51.121434','2026-07-12 05:01:25.661316','UNPAID',_binary '\�\0\0\0\0\0!O%ttqZ@�\����$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993','/uploads/booking-proofs/16_16_1_31293806-e015-48a0-8325-255a4d76718d.jpg','2026-07-12 05:01:25.659373'),(17,5,4,1,4,'Tắm thú cưng cơ bản','Phổ thông ','2026-07-12 13:46:13','',40000.00,0.00,40000.00,'ON_THE_WAY','2026-07-12 20:46:13.510592','2026-07-12 20:48:31.451076','UNPAID',_binary '\�\0\0\0\0\0�͓stqZ@A\�Ň$@','cod','Tắm thú cưng cơ bản',90,'hihi','035299993',NULL,NULL),(18,5,5,15,6,'Nail mắt mèo đỏ rực rỡ','Cơ bản','2026-07-13 06:01:57','',150000.00,0.00,150000.00,'PENDING','2026-07-13 13:01:56.851182','2026-07-13 13:01:56.851182','UNPAID',_binary '\�\0\0\0\0\0_~<YtqZ@\�\�\�\��$@','cod','Nail mắt mèo đỏ rực rỡ',60,'hihi','035299993',NULL,NULL);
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

-- Dump completed on 2026-07-16 20:24:12
