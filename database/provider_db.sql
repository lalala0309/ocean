-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: provider_db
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
-- Table structure for table `provider_addresses`
--

DROP TABLE IF EXISTS `provider_addresses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_addresses` (
  `address_id` bigint NOT NULL AUTO_INCREMENT,
  `provider_id` bigint NOT NULL,
  `location_type` varchar(50) DEFAULT NULL,
  `location` point /*!80003 SRID 4326 */ DEFAULT NULL,
  `address_text` varchar(255) DEFAULT NULL,
  `province_code` varchar(10) NOT NULL,
  `commune_code` varchar(10) NOT NULL,
  `is_primary` tinyint(1) DEFAULT '0',
  `note` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`address_id`),
  KEY `fk_address_provider` (`provider_id`),
  KEY `idx_province_code` (`province_code`),
  KEY `idx_commune_code` (`commune_code`),
  CONSTRAINT `fk_address_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_addresses`
--

LOCK TABLES `provider_addresses` WRITE;
/*!40000 ALTER TABLE `provider_addresses` DISABLE KEYS */;
INSERT INTO `provider_addresses` VALUES (1,1,'SHOP',NULL,'19/10 Nguyễn Ngọc Trai','','',1,NULL,'2026-07-24 10:10:04'),(2,2,'SHOP',NULL,'','','',1,NULL,'2026-07-24 10:51:03'),(3,4,'SHOP',NULL,'','','',1,NULL,'2026-07-25 07:42:13'),(4,3,NULL,_binary '\�\0\0\0\0\0\�2ı.>Z@�\�ǘ��$@','','92','31135',1,NULL,'2026-07-25 07:52:11');
/*!40000 ALTER TABLE `provider_addresses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_employees`
--

DROP TABLE IF EXISTS `provider_employees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_employees` (
  `employee_id` bigint NOT NULL AUTO_INCREMENT,
  `provider_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `display_name` varchar(255) NOT NULL,
  `avatar_url` varchar(500) DEFAULT NULL,
  `work_status` varchar(50) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `joined_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `left_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `booking_count` bigint NOT NULL,
  `rating_avg` decimal(3,2) NOT NULL,
  `rating_count` int NOT NULL,
  `rating_sum` bigint NOT NULL,
  PRIMARY KEY (`employee_id`),
  KEY `fk_employee_provider` (`provider_id`),
  CONSTRAINT `fk_employee_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_employees`
--

LOCK TABLES `provider_employees` WRITE;
/*!40000 ALTER TABLE `provider_employees` DISABLE KEYS */;
INSERT INTO `provider_employees` VALUES (1,3,7,'Nguyễn Thị Nữ ',NULL,'AVAILABLE',1,'2026-07-25 07:59:02',NULL,'2026-07-25 07:59:02','2026-07-25 10:19:29',1,5.00,1,5),(2,3,8,'Lê Thị Ngọc',NULL,'AVAILABLE',1,'2026-07-25 08:00:29',NULL,'2026-07-25 08:00:29','2026-07-25 08:00:29',0,0.00,0,0);
/*!40000 ALTER TABLE `provider_employees` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_galleries`
--

DROP TABLE IF EXISTS `provider_galleries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_galleries` (
  `provider_gallery_id` bigint NOT NULL AUTO_INCREMENT,
  `provider_id` bigint NOT NULL,
  `image_url` varchar(500) NOT NULL,
  `caption` varchar(255) DEFAULT NULL,
  `sort_order` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`provider_gallery_id`),
  KEY `fk_gallery_provider` (`provider_id`),
  CONSTRAINT `fk_gallery_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_galleries`
--

LOCK TABLES `provider_galleries` WRITE;
/*!40000 ALTER TABLE `provider_galleries` DISABLE KEYS */;
/*!40000 ALTER TABLE `provider_galleries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_profiles`
--

DROP TABLE IF EXISTS `provider_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_profiles` (
  `profile_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `provider_type` varchar(255) NOT NULL,
  `shop_name` varchar(255) NOT NULL,
  `description` text,
  `avatar_url` varchar(255) DEFAULT NULL,
  `cover_url` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `status` varchar(255) NOT NULL,
  `is_open` tinyint(1) DEFAULT '1',
  `rating_avg` decimal(3,2) NOT NULL,
  `rating_count` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `registration_request_id` bigint DEFAULT NULL,
  `service_category_id` bigint DEFAULT NULL,
  `experience_description` text,
  `experience_years` int DEFAULT NULL,
  `booking_count` bigint NOT NULL,
  `rating_sum` bigint NOT NULL,
  PRIMARY KEY (`profile_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_profiles`
--

LOCK TABLES `provider_profiles` WRITE;
/*!40000 ALTER TABLE `provider_profiles` DISABLE KEYS */;
INSERT INTO `provider_profiles` VALUES (1,2,'INDIVIDUAL','MewMew Shop','','/uploads/providers/avatars/provider_1_avatar_1784887805209.jpg','/uploads/providers/covers/provider_1_cover_1784887805293.jfif','095885855','ACTIVE',1,0.00,0,'2026-07-24 09:56:24','2026-07-24 10:10:05',1,1,'Cửa tiệm thú cưng siêu xinh của mình',1,0,0),(2,3,'INDIVIDUAL','Rose','','/uploads/providers/avatars/provider_2_avatar_1784890263533.jfif','/uploads/providers/covers/provider_2_cover_1784890263570.jfif','0988737737','ACTIVE',1,0.00,0,'2026-07-24 10:44:12','2026-07-24 10:51:04',2,3,'Chăm sóc sắc đẹp cho chị em',1,0,0),(3,4,'ORGANIZATION','NinhKieuCare','','/uploads/providers/avatars/provider_3_avatar_1784967677887.avif','/uploads/providers/covers/provider_3_cover_1784967609160.webp','08488844','ACTIVE',1,5.00,1,'2026-07-24 13:00:21','2026-07-25 08:33:57',4,2,NULL,NULL,1,5),(4,5,'INDIVIDUAL','CleanHome','','/uploads/providers/avatars/provider_4_avatar_1784965334302.jfif','/uploads/providers/covers/provider_4_cover_1784965493405.jpg','098587755','ACTIVE',1,5.00,1,'2026-07-24 13:00:26','2026-07-25 07:44:53',3,8,'',3,1,5);
/*!40000 ALTER TABLE `provider_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_registration_requests`
--

DROP TABLE IF EXISTS `provider_registration_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_registration_requests` (
  `request_id` bigint NOT NULL AUTO_INCREMENT,
  `owner_auth_id` bigint DEFAULT NULL,
  `full_name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `phone` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(255) DEFAULT NULL,
  `provider_type` varchar(255) NOT NULL,
  `shop_name` varchar(255) NOT NULL,
  `shop_phone` varchar(255) DEFAULT NULL,
  `service_category_id` bigint DEFAULT NULL,
  `status` varchar(255) NOT NULL,
  `reject_reason` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `business_license_url` varchar(255) DEFAULT NULL,
  `certificate_url` varchar(255) DEFAULT NULL,
  `experience_description` text,
  `experience_years` int DEFAULT NULL,
  `identity_back_url` varchar(255) DEFAULT NULL,
  `identity_front_url` varchar(255) DEFAULT NULL,
  `identity_number` varchar(255) DEFAULT NULL,
  `tax_code` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`request_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_registration_requests`
--

LOCK TABLES `provider_registration_requests` WRITE;
/*!40000 ALTER TABLE `provider_registration_requests` DISABLE KEYS */;
INSERT INTO `provider_registration_requests` VALUES (1,2,'Nguyen Tan Kiet','kietb2204944@student.ctu.edu.vn','0968857575','$2a$10$eT2XyiJgMP158YUDiggw8e6KuQu9mw0VGcVWZIGSJlUFmwhn/JJvK','2026-07-23','Nam','INDIVIDUAL','MewMew Shop','095885855',1,'APPROVED',NULL,'2026-07-24 09:48:04','2026-07-24 09:56:24',NULL,'/uploads/providers/registration/certificates/72dcc52f-2e9b-43fa-b2fd-7929ea8e2aa6.png','Cửa tiệm thú cưng siêu xinh của mình',1,'/uploads/providers/registration/identity-back/f8a27951-23de-4d34-9134-f6350e854cc1.jfif','/uploads/providers/registration/identity-front/4a0deb16-eb6e-4d65-a47c-a0fc4dea5e63.jfif','0329858858585',NULL),(2,3,'Nguyen Van A','lalala030904@gmail.com','09877654446','$2a$10$80Vl43UyEeS8bxMilITH8eIrE4NILsU/h7TlmCCIbZBaiXgVtTtVW','2026-07-23','Nam','INDIVIDUAL','Rose','0988737737',3,'APPROVED',NULL,'2026-07-24 10:43:47','2026-07-24 10:44:12',NULL,NULL,'Chăm sóc sắc đẹp cho chị em',1,'/uploads/providers/registration/identity-back/744f2fce-09d9-4135-b035-ef51c8f0950f.jfif','/uploads/providers/registration/identity-front/2c6a2f91-5ee6-49f3-ac9e-bb8504708f69.jfif','03292599595995',NULL),(3,5,'Nguyen Van B','ntkiet394@gmail.com','09874747747','$2a$10$navNLtb./Ro42Qc0J/KbuO3yIFh9cuSpLNi0jKFxv0a4XYGbJIKCC','2026-07-23','Nam','INDIVIDUAL','CleanHome','098587755',8,'APPROVED',NULL,'2026-07-24 12:33:41','2026-07-24 13:00:26',NULL,NULL,'',3,'/uploads/providers/registration/identity-back/582e995c-1f95-414d-a6af-1fb07c9625b6.jfif','/uploads/providers/registration/identity-front/f38fbc4a-e6e1-4faa-aad4-27bf8faaa529.jfif','0988888999',NULL),(4,4,'Nguyen Thi C','user@gmail.com','09888484','$2a$10$91PMjzrV06FewUsC0kIUB.eUiCwD2GPhlU8JVzPi9FNcf3Zod3bgC','2026-07-22','Nam','ORGANIZATION','NinhKieuCare','08488844',2,'APPROVED',NULL,'2026-07-24 12:37:47','2026-07-24 13:00:21','/uploads/providers/registration/business-licenses/660b62ba-6aca-4375-bde7-e2f4596bc506.png',NULL,NULL,NULL,'/uploads/providers/registration/identity-back/d206fbc6-5ffe-41d6-9ede-3122fd1527d1.jfif','/uploads/providers/registration/identity-front/da1e6501-be31-45ea-b369-1344ee9bf704.jfif','0988377474','0988488494'),(5,NULL,'Vạn Âu Thiên Vũ','tankietn322@gmail.com','09474747747','$2a$10$XBC4ziW5REhiHdvo5lVKcualxJu937fWb81ECI.q.uYLgdJvKFOsC','2026-07-24','Nam','INDIVIDUAL','Biển Đông ','094774747',6,'REJECTED','Giấy tờ chưa đủ minh chứng','2026-07-25 10:30:05','2026-09-15 19:22:04',NULL,'/uploads/providers/registration/certificates/87fd48ca-6f5b-4146-8616-b23715941a12.png','',2,'/uploads/providers/registration/identity-back/58e62ead-7522-4a21-ba0c-96f9321f9ca3.jfif','/uploads/providers/registration/identity-front/4bc11b30-a460-419a-b1d0-3442ae14a258.jfif','03294884848',NULL);
/*!40000 ALTER TABLE `provider_registration_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_working_hours`
--

DROP TABLE IF EXISTS `provider_working_hours`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_working_hours` (
  `working_hour_id` bigint NOT NULL AUTO_INCREMENT,
  `provider_id` bigint NOT NULL,
  `day_of_week` int NOT NULL,
  `open_time` time DEFAULT NULL,
  `close_time` time DEFAULT NULL,
  `is_closed` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`working_hour_id`),
  KEY `fk_working_hours_provider` (`provider_id`),
  CONSTRAINT `fk_working_hours_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_working_hours`
--

LOCK TABLES `provider_working_hours` WRITE;
/*!40000 ALTER TABLE `provider_working_hours` DISABLE KEYS */;
/*!40000 ALTER TABLE `provider_working_hours` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-23 20:45:43
