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
  `location` point NOT NULL /*!80003 SRID 4326 */,
  `address_text` varchar(255) DEFAULT NULL,
  `province` varchar(100) DEFAULT NULL,
  `ward` varchar(100) DEFAULT NULL,
  `is_primary` tinyint(1) DEFAULT '0',
  `note` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`address_id`),
  SPATIAL KEY `location` (`location`),
  KEY `fk_address_provider` (`provider_id`),
  CONSTRAINT `fk_address_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_addresses`
--

LOCK TABLES `provider_addresses` WRITE;
/*!40000 ALTER TABLE `provider_addresses` DISABLE KEYS */;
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
  PRIMARY KEY (`employee_id`),
  KEY `fk_employee_provider` (`provider_id`),
  CONSTRAINT `fk_employee_provider` FOREIGN KEY (`provider_id`) REFERENCES `provider_profiles` (`profile_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_employees`
--

LOCK TABLES `provider_employees` WRITE;
/*!40000 ALTER TABLE `provider_employees` DISABLE KEYS */;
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
  `rating_avg` decimal(38,2) DEFAULT NULL,
  `rating_count` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `registration_request_id` bigint DEFAULT NULL,
  `service_category_id` bigint DEFAULT NULL,
  PRIMARY KEY (`profile_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_profiles`
--

LOCK TABLES `provider_profiles` WRITE;
/*!40000 ALTER TABLE `provider_profiles` DISABLE KEYS */;
INSERT INTO `provider_profiles` VALUES (4,14,'ORGANIZATION','Bạch Tuyết','','/uploads/providers/avatars/provider_4_avatar_1780897101484.jpg','/uploads/providers/covers/provider_4_cover_1780896469056.jfif','0987654321','ACTIVE',1,0.00,0,'2026-06-08 05:25:28','2026-06-08 05:38:22',4,2),(5,15,'INDIVIDUAL','Móng tay dài','','/uploads/providers/avatars/provider_5_avatar_1780898190544.jpg','/uploads/providers/covers/provider_5_cover_1780898190593.jfif','0987654321','ACTIVE',1,0.00,0,'2026-06-08 05:51:34','2026-06-08 05:56:31',5,1);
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
  PRIMARY KEY (`request_id`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_registration_requests`
--

LOCK TABLES `provider_registration_requests` WRITE;
/*!40000 ALTER TABLE `provider_registration_requests` DISABLE KEYS */;
INSERT INTO `provider_registration_requests` VALUES (4,14,'Tào Túng Thiếu','tankietn322@gmail.com','0999999999','123456','2026-06-27','Nam','ORGANIZATION','Bạch Tuyết','0987654321',2,'APPROVED',NULL,'2026-06-08 05:25:17','2026-06-08 05:25:28'),(5,15,'La La La','kietb2204944@student.cu.edu.vn','0987654321','123456','2026-06-09','Nam','INDIVIDUAL','Móng tay dài','0987654321',1,'APPROVED',NULL,'2026-06-08 05:48:25','2026-06-08 05:51:34');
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

-- Dump completed on 2026-06-08 14:09:37
