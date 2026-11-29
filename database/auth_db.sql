-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: auth_db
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
-- Table structure for table `auth_reputation_penalty_events`
--

DROP TABLE IF EXISTS `auth_reputation_penalty_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_reputation_penalty_events` (
  `booking_id` bigint NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `customer_id` bigint NOT NULL,
  `penalty_points` int NOT NULL,
  `penalty_type` varchar(50) NOT NULL,
  PRIMARY KEY (`booking_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_reputation_penalty_events`
--

LOCK TABLES `auth_reputation_penalty_events` WRITE;
/*!40000 ALTER TABLE `auth_reputation_penalty_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_reputation_penalty_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_users`
--

DROP TABLE IF EXISTS `auth_users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_users` (
  `auth_id` bigint NOT NULL AUTO_INCREMENT,
  `role_id` bigint NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(255) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `full_name` varchar(255) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `gender` varchar(255) DEFAULT NULL,
  `avatar_url` varchar(255) DEFAULT NULL,
  `status` varchar(255) DEFAULT NULL,
  `email_verified` tinyint(1) DEFAULT '0',
  `phone_verified` tinyint(1) DEFAULT '0',
  `last_login_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `location` point /*!80003 SRID 4326 */ DEFAULT NULL,
  `location_updated_at` datetime(6) DEFAULT NULL,
  `cover_url` varchar(255) DEFAULT NULL,
  `ban_reason` text,
  `suspended_until` datetime(6) DEFAULT NULL,
  `booking_blocked_until` datetime(6) DEFAULT NULL,
  `reputation_score` int NOT NULL,
  `refund_account_name` varchar(150) DEFAULT NULL,
  `refund_account_number` varchar(50) DEFAULT NULL,
  `refund_bank_code` varchar(50) DEFAULT NULL,
  PRIMARY KEY (`auth_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `fk_user_role` (`role_id`),
  CONSTRAINT `fk_user_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_users`
--

LOCK TABLES `auth_users` WRITE;
/*!40000 ALTER TABLE `auth_users` DISABLE KEYS */;
INSERT INTO `auth_users` VALUES (1,1,'admin@gmail.com','098737737','$2a$10$a2ZysYSAgB57MV6c4ScBAOZJWW3joe49sBhrUpGac4z/7exC/bBD.','Administrator','2026-07-23','Nam',NULL,'ACTIVE',0,0,NULL,'2026-07-24 09:11:15','2026-07-24 09:12:22',_binary '\Ê\0\0\0\0\0usõ6tqZ@å\Èã$@','2026-09-25 00:59:35.031242',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(2,2,'kietb2204944@student.ctu.edu.vn','0968857575','$2a$10$eT2XyiJgMP158YUDiggw8e6KuQu9mw0VGcVWZIGSJlUFmwhn/JJvK','Nguyen Tan Kiet','2026-07-23','Nam',NULL,'ACTIVE',0,0,NULL,'2026-07-24 09:56:24','2026-07-24 10:10:05',_binary '\Ê\0\0\0\0\0\ \·6esqZ@SÅ˝ù$@','2026-11-25 00:53:08.744489',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(3,2,'lalala030904@gmail.com','09877654446','$2a$10$80Vl43UyEeS8bxMilITH8eIrE4NILsU/h7TlmCCIbZBaiXgVtTtVW','Nguy·ªÖn VƒÉn An','2026-07-23','Nam',NULL,'ACTIVE',0,0,NULL,'2026-07-24 10:44:12','2026-07-25 08:35:47',_binary '\Ê\0\0\0\0\0\ 2ƒ±.>Z@Ç\‚«òª∂$@','2026-07-29 01:31:22.816783',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(4,3,'user@gmail.com','09888484','$2a$10$91PMjzrV06FewUsC0kIUB.eUiCwD2GPhlU8JVzPi9FNcf3Zod3bgC','Nguy·ªÖn Th·ªã C·∫©m','2026-07-22','Nam',NULL,'ACTIVE',0,0,NULL,'2026-07-24 13:00:21','2026-07-25 08:33:57',_binary '\Ê\0\0\0\0\0Sˆ©\◊sqZ@úY)eõ$@','2026-11-25 00:57:33.061431',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(5,2,'ntkiet394@gmail.com','09874747747','$2a$10$navNLtb./Ro42Qc0J/KbuO3yIFh9cuSpLNi0jKFxv0a4XYGbJIKCC','Tan Kiet Nguyen','2026-07-23','Nam','https://lh3.googleusercontent.com/a/ACg8ocLvBtfaHtfSnvvfov8TKUcPnpW8w0XWvCB7083KxxVuhE4Dog=s96-c','ACTIVE',0,0,NULL,'2026-07-24 13:00:26','2026-09-14 22:20:06',_binary '\Ê\0\0\0\0\0\”˜1tqZ@ì\\Ωà$@','2026-09-15 05:20:06.374916',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(6,5,'nguoidung@gmail.com','094988494','$2a$10$mY6eZsrTaf1ihWBnOtTrw.S9juTlAH061Vf8yZkn9/dKZI4fgcZZ2','Nguy·ªÖn Tr·∫ßn L√™ Hu·ª≥nh','2026-07-23','Nam','/uploads/customers/avatars/customer_6_avatar_1784912485366.png','ACTIVE',0,0,NULL,'2026-07-24 13:32:08','2026-07-28 19:11:21',_binary '\Ê\0\0\0\0\0Sˆ©\◊sqZ@úY)eõ$@','2026-11-25 00:57:14.314912',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(7,4,'ntnu01010@gmail.com','098477744','$2a$10$G5uVao0TfRTyoKoN1zdU7e1kurVhXPQ81a027dSPKmqg28dkoeIJO','Nguy·ªÖn Th·ªã N·ªØ ','2026-07-22','N·ªØ','/uploads/employees/avatars/employee_7_avatar_1784966342986.png','ACTIVE',0,0,NULL,'2026-07-25 07:59:03','2026-07-25 07:59:03',_binary '\Ê\0\0\0\0\0Sˆ©\◊sqZ@úY)eõ$@','2026-11-25 00:57:51.432261',NULL,NULL,NULL,NULL,100,NULL,NULL,NULL),(8,4,'ltngoc@gmail.com','049488484','$2a$10$Eg/lv9ZPCzXbsMjHfjfUJOxLJFviYXd5F6mtfszLhkD1O2tccmhJe','L√™ Th·ªã Ng·ªçc','2026-07-15','N·ªØ','/uploads/employees/avatars/employee_8_avatar_1784966429766.jpg','ACTIVE',0,0,NULL,'2026-07-25 08:00:30','2026-07-25 08:00:30',NULL,NULL,NULL,NULL,NULL,NULL,100,NULL,NULL,NULL);
/*!40000 ALTER TABLE `auth_users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `auth_violations`
--

DROP TABLE IF EXISTS `auth_violations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_violations` (
  `violation_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `issued_by` bigint DEFAULT NULL,
  `type` varchar(255) DEFAULT NULL,
  `severity` varchar(255) DEFAULT NULL,
  `reason` text NOT NULL,
  `action` varchar(255) DEFAULT NULL,
  `lock_duration_hours` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `effective_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `unlock_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `create_at` datetime(6) DEFAULT NULL,
  `issue_by` bigint DEFAULT NULL,
  PRIMARY KEY (`violation_id`),
  KEY `fk_violation_user` (`user_id`),
  CONSTRAINT `fk_violation_user` FOREIGN KEY (`user_id`) REFERENCES `auth_users` (`auth_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_violations`
--

LOCK TABLES `auth_violations` WRITE;
/*!40000 ALTER TABLE `auth_violations` DISABLE KEYS */;
/*!40000 ALTER TABLE `auth_violations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `password_reset_otps`
--

DROP TABLE IF EXISTS `password_reset_otps`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `password_reset_otps` (
  `otp_id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `email` varchar(255) NOT NULL,
  `expires_at` datetime(6) NOT NULL,
  `otp_code` varchar(6) NOT NULL,
  `reset_token` varchar(255) DEFAULT NULL,
  `used` bit(1) DEFAULT NULL,
  `verified` bit(1) DEFAULT NULL,
  PRIMARY KEY (`otp_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `password_reset_otps`
--

LOCK TABLES `password_reset_otps` WRITE;
/*!40000 ALTER TABLE `password_reset_otps` DISABLE KEYS */;
/*!40000 ALTER TABLE `password_reset_otps` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` bigint NOT NULL AUTO_INCREMENT,
  `name` varchar(255) DEFAULT NULL,
  `display_name` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `name` (`name`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'ADMIN','Qu·∫£n tr·ªã vi√™n','2026-05-23 12:23:49'),(2,'SERVICE_PROVIDER_INDIVIDUAL','Nh√† cung c·∫•p d·ªãch v·ª• c√° nh√¢n','2026-05-23 12:23:49'),(3,'SERVICE_PROVIDER_ORGANIZATION','Nh√† cung c·∫•p d·ªãch v·ª• t·∫≠p th·ªÉ','2026-05-23 12:23:49'),(4,'STAFF','Nh√¢n vi√™n','2026-05-23 12:23:49'),(5,'CUSTOMER','Kh√°ch h√†ng','2026-05-23 12:23:49');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-11-30  3:59:22
