-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: review_db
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
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_ai_scores`
--

LOCK TABLES `review_ai_scores` WRITE;
/*!40000 ALTER TABLE `review_ai_scores` DISABLE KEYS */;
INSERT INTO `review_ai_scores` VALUES (2,31,0.0046,0.0000,0.0003,0.0169,0.0000,0.2795,0.3801,1,'SAFE',50,'2026-06-29 04:59:59','2026-06-29 04:59:59',0.0000,0.0000,0.0000,0.0000),(3,34,0.0046,0.0000,0.0003,0.0000,0.0000,0.0000,0.0046,1,'SAFE',54,'2026-06-29 05:17:25','2026-06-29 05:17:25',0.0000,0.0000,0.0000,0.0000),(4,38,0.2612,0.0000,0.0073,0.0669,0.0000,0.0874,0.4098,1,'SAFE',64,'2026-06-29 05:33:19','2026-06-29 05:33:18',0.0000,0.0000,0.0000,0.0000),(5,42,0.0000,0.0000,0.0000,0.0000,0.0000,0.0000,0.0000,1,'SAFE',NULL,'2026-07-12 04:19:32','2026-07-12 04:19:31',0.0000,0.0000,0.0000,0.0000),(6,44,0.0108,0.0000,0.0005,0.0000,0.0000,0.0000,0.0108,1,'SAFE',295,'2026-07-12 05:01:51','2026-07-12 05:01:50',0.0000,0.0000,0.0000,0.0000);
/*!40000 ALTER TABLE `review_ai_scores` ENABLE KEYS */;
UNLOCK TABLES;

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
-- Dumping data for table `review_helpfuls`
--

LOCK TABLES `review_helpfuls` WRITE;
/*!40000 ALTER TABLE `review_helpfuls` DISABLE KEYS */;
INSERT INTO `review_helpfuls` VALUES (3,'2026-06-29 07:37:09.755560',19,38);
/*!40000 ALTER TABLE `review_helpfuls` ENABLE KEYS */;
UNLOCK TABLES;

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
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `review_images`
--

LOCK TABLES `review_images` WRITE;
/*!40000 ALTER TABLE `review_images` DISABLE KEYS */;
INSERT INTO `review_images` VALUES (25,31,'/uploads/reviews/823f0880-0d34-46d3-8a1c-0adaa0059ec0.jfif','SAFE',0,'2026-06-29 04:59:54'),(32,38,'/uploads/reviews/2db16c79-4aa5-4fef-a8fb-655f36635ef4.jpg','SAFE',0,'2026-06-29 05:33:07'),(33,38,'/uploads/reviews/a271fe1d-5268-460e-98ef-463249b48056.png','SAFE',1,'2026-06-29 05:33:07'),(34,38,'/uploads/reviews/0593c26a-32db-4f15-b729-d3a50166e82f.jpg','SAFE',2,'2026-06-29 05:33:07'),(35,38,'/uploads/reviews/5f532378-38fd-4eb4-b85f-37a30a0dd6ac.jpg','SAFE',3,'2026-06-29 05:33:07');
/*!40000 ALTER TABLE `review_images` ENABLE KEYS */;
UNLOCK TABLES;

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
-- Dumping data for table `review_replies`
--

LOCK TABLES `review_replies` WRITE;
/*!40000 ALTER TABLE `review_replies` DISABLE KEYS */;
INSERT INTO `review_replies` VALUES (1,31,4,'hihi','SAFE','2026-06-30 01:51:09','2026-06-30 02:10:34'),(2,38,4,'ngu','NOT_SCANNED','2026-06-30 01:52:34','2026-06-30 01:52:34');
/*!40000 ALTER TABLE `review_replies` ENABLE KEYS */;
UNLOCK TABLES;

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
  KEY `idx_booking` (`booking_id`),
  CONSTRAINT `reviews_chk_1` CHECK ((`rating` between 1 and 5))
) ENGINE=InnoDB AUTO_INCREMENT=45 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reviews`
--

LOCK TABLES `reviews` WRITE;
/*!40000 ALTER TABLE `reviews` DISABLE KEYS */;
INSERT INTO `reviews` VALUES (31,6,5,4,12,4,'hihi','VISIBLE','SAFE',0,'2026-06-29 04:59:54','2026-06-29 04:59:59',NULL),(34,4,5,5,15,4,'hihi','VISIBLE','SAFE',0,'2026-06-29 05:17:25','2026-06-29 05:17:25',NULL),(38,3,5,4,1,4,'dịch vụ cũng tạm, nhân viên cũng tạm ','VISIBLE','SAFE',1,'2026-06-29 05:33:07','2026-06-29 07:37:09',NULL),(42,15,5,4,1,5,'','VISIBLE','SAFE',0,'2026-07-12 04:19:31','2026-07-12 04:19:31',4),(44,16,5,4,1,1,'tạm ổn ','VISIBLE','SAFE',0,'2026-07-12 05:01:50','2026-07-12 05:01:50',4);
/*!40000 ALTER TABLE `reviews` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-07-16 20:23:49
