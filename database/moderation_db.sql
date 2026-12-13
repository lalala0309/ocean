-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: moderation_db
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
-- Table structure for table `blocked_contents`
--

DROP TABLE IF EXISTS `blocked_contents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `blocked_contents` (
  `block_id` bigint NOT NULL AUTO_INCREMENT,
  `source_type` enum('CHAT','REVIEW','IMAGE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `block_level` enum('SOFT','HARD') COLLATE utf8mb4_unicode_ci DEFAULT 'SOFT',
  `action_taken` enum('HIDE','DELETE','BAN_USER') COLLATE utf8mb4_unicode_ci DEFAULT 'HIDE',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`block_id`),
  KEY `idx_source` (`source_type`,`source_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_bc_source_created` (`source_type`,`source_id`,`created_at`),
  KEY `idx_bc_user_created` (`user_id`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `blocked_contents`
--

LOCK TABLES `blocked_contents` WRITE;
/*!40000 ALTER TABLE `blocked_contents` DISABLE KEYS */;
/*!40000 ALTER TABLE `blocked_contents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `image_scan_results`
--

DROP TABLE IF EXISTS `image_scan_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `image_scan_results` (
  `result_id` bigint NOT NULL AUTO_INCREMENT,
  `log_id` bigint NOT NULL,
  `is_safe` tinyint(1) DEFAULT '1',
  `violence_score` decimal(5,2) DEFAULT '0.00',
  `gore_score` decimal(5,2) DEFAULT '0.00',
  `adult_content_score` decimal(5,2) DEFAULT '0.00',
  `nudity_detected` tinyint(1) DEFAULT '0',
  `object_detected` text COLLATE utf8mb4_unicode_ci,
  `confidence_score` decimal(5,2) DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `blood_score` decimal(5,2) DEFAULT NULL,
  `dead_body_score` decimal(5,2) DEFAULT NULL,
  `horror_score` decimal(5,2) DEFAULT NULL,
  `weapon_score` decimal(5,2) DEFAULT NULL,
  PRIMARY KEY (`result_id`),
  KEY `idx_log` (`log_id`),
  KEY `idx_safe` (`is_safe`),
  CONSTRAINT `fk_image_log` FOREIGN KEY (`log_id`) REFERENCES `moderation_logs` (`log_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `image_scan_results`
--

LOCK TABLES `image_scan_results` WRITE;
/*!40000 ALTER TABLE `image_scan_results` DISABLE KEYS */;
/*!40000 ALTER TABLE `image_scan_results` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `moderation_logs`
--

DROP TABLE IF EXISTS `moderation_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `moderation_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `source_type` enum('CHAT','REVIEW','IMAGE') COLLATE utf8mb4_unicode_ci NOT NULL,
  `source_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `content_type` enum('TEXT','IMAGE','VIDEO') COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('PENDING','PROCESSED','FAILED') COLLATE utf8mb4_unicode_ci DEFAULT 'PENDING',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `processed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`log_id`),
  KEY `idx_source` (`source_type`,`source_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_ml_source_created` (`source_type`,`source_id`,`created_at`),
  KEY `idx_ml_user_created` (`user_id`,`created_at`),
  KEY `idx_ml_status_created` (`status`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `moderation_logs`
--

LOCK TABLES `moderation_logs` WRITE;
/*!40000 ALTER TABLE `moderation_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `moderation_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `text_scan_results`
--

DROP TABLE IF EXISTS `text_scan_results`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `text_scan_results` (
  `result_id` bigint NOT NULL AUTO_INCREMENT,
  `log_id` bigint NOT NULL,
  `is_safe` tinyint(1) DEFAULT '1',
  `toxicity_score` decimal(5,2) DEFAULT '0.00',
  `spam_score` decimal(5,2) DEFAULT '0.00',
  `hate_speech_score` decimal(5,2) DEFAULT '0.00',
  `detected_language` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `reason` text COLLATE utf8mb4_unicode_ci,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`result_id`),
  KEY `idx_log` (`log_id`),
  KEY `idx_safe` (`is_safe`),
  CONSTRAINT `fk_text_log` FOREIGN KEY (`log_id`) REFERENCES `moderation_logs` (`log_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=1 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `text_scan_results`
--

LOCK TABLES `text_scan_results` WRITE;
/*!40000 ALTER TABLE `text_scan_results` DISABLE KEYS */;
/*!40000 ALTER TABLE `text_scan_results` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-11  3:56:19
