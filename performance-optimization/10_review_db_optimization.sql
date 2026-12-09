-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: review_db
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
-- Table structure for table `review_ai_scores`
--

DROP TABLE IF EXISTS `review_ai_scores`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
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
  `ai_decision` enum('SAFE','FLAGGED','BLOCKED','REVIEW_REQUIRED') DEFAULT 'SAFE',
  `moderation_log_id` bigint DEFAULT NULL,
  `scanned_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `blood_score` decimal(5,4) DEFAULT NULL,
  `dead_body_score` decimal(5,4) DEFAULT NULL,
  `horror_score` decimal(5,4) DEFAULT NULL,
  `weapon_score` decimal(5,4) DEFAULT NULL,
  PRIMARY KEY (`score_id`),
  UNIQUE KEY `review_id` (`review_id`),
  CONSTRAINT `review_ai_scores_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=11 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `review_helpfuls`
--

DROP TABLE IF EXISTS `review_helpfuls`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_helpfuls` (
  `helpful_id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) DEFAULT NULL,
  `user_id` bigint NOT NULL,
  `review_id` bigint NOT NULL,
  PRIMARY KEY (`helpful_id`),
  UNIQUE KEY `UKd88hp387ee89e1dko4epab2hk` (`review_id`,`user_id`),
  CONSTRAINT `FKi50erecn5euld6q35tjbk5p5v` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `review_images`
--

DROP TABLE IF EXISTS `review_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_images` (
  `image_id` bigint NOT NULL AUTO_INCREMENT,
  `review_id` bigint NOT NULL,
  `image_url` varchar(1000) NOT NULL,
  `moderation_status` enum('NOT_SCANNED','SCANNING','SAFE','FLAGGED','BLOCKED') DEFAULT 'NOT_SCANNED',
  `display_order` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`image_id`),
  KEY `idx_review` (`review_id`),
  CONSTRAINT `review_images_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=46 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `review_replies`
--

DROP TABLE IF EXISTS `review_replies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `review_replies` (
  `reply_id` bigint NOT NULL AUTO_INCREMENT,
  `review_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `reply_content` text NOT NULL,
  `moderation_status` enum('NOT_SCANNED','SCANNING','SAFE','FLAGGED','BLOCKED') DEFAULT 'NOT_SCANNED',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`reply_id`),
  UNIQUE KEY `review_id` (`review_id`),
  CONSTRAINT `review_replies_ibfk_1` FOREIGN KEY (`review_id`) REFERENCES `reviews` (`review_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `reviews`
--

DROP TABLE IF EXISTS `reviews`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reviews` (
  `review_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `service_id` bigint DEFAULT NULL,
  `rating` int NOT NULL,
  `comment` text,
  `status` enum('PENDING','VISIBLE','HIDDEN','BLOCKED') DEFAULT 'PENDING',
  `moderation_status` enum('NOT_SCANNED','SCANNING','SAFE','FLAGGED','BLOCKED') DEFAULT 'NOT_SCANNED',
  `helpful_count` int DEFAULT '0',
  `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `package_id` bigint DEFAULT NULL,
  PRIMARY KEY (`review_id`),
  UNIQUE KEY `uk_reviews_booking` (`booking_id`),
  KEY `idx_user` (`user_id`),
  KEY `idx_provider` (`provider_id`),
  KEY `idx_reviews_service_status_created` (`service_id`,`status`,`created_at`),
  KEY `idx_reviews_provider_status` (`provider_id`,`status`),
  KEY `idx_reviews_user_status_moderation` (`user_id`,`status`,`moderation_status`),
  CONSTRAINT `reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=59 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping events for database 'review_db'
--

--
-- Dumping routines for database 'review_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-06 22:53:50
