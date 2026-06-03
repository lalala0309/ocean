-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: call_db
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
-- Table structure for table `call_ice_candidates`
--

DROP TABLE IF EXISTS `call_ice_candidates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_ice_candidates` (
  `candidate_id` bigint NOT NULL AUTO_INCREMENT,
  `call_id` bigint NOT NULL,
  `sender_id` bigint NOT NULL,
  `candidate` text NOT NULL,
  `sdp_mid` varchar(255) DEFAULT NULL,
  `sdp_mline_index` int DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`candidate_id`),
  KEY `fk_candidate_call` (`call_id`),
  CONSTRAINT `fk_candidate_call` FOREIGN KEY (`call_id`) REFERENCES `call_sessions` (`call_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_ice_candidates`
--

LOCK TABLES `call_ice_candidates` WRITE;
/*!40000 ALTER TABLE `call_ice_candidates` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_ice_candidates` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `call_notifications`
--

DROP TABLE IF EXISTS `call_notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_notifications` (
  `notification_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `call_id` bigint NOT NULL,
  `type` enum('MISSED_CALL','INCOMING_CALL','CALL_ENDED') NOT NULL,
  `is_read` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`),
  KEY `fk_notification_call` (`call_id`),
  CONSTRAINT `fk_notification_call` FOREIGN KEY (`call_id`) REFERENCES `call_sessions` (`call_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_notifications`
--

LOCK TABLES `call_notifications` WRITE;
/*!40000 ALTER TABLE `call_notifications` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `call_participants`
--

DROP TABLE IF EXISTS `call_participants`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_participants` (
  `participant_id` bigint NOT NULL AUTO_INCREMENT,
  `call_id` bigint NOT NULL,
  `user_id` bigint NOT NULL,
  `joined_at` timestamp NULL DEFAULT NULL,
  `left_at` timestamp NULL DEFAULT NULL,
  `is_caller` tinyint(1) DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`participant_id`),
  KEY `fk_participant_call` (`call_id`),
  CONSTRAINT `fk_participant_call` FOREIGN KEY (`call_id`) REFERENCES `call_sessions` (`call_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_participants`
--

LOCK TABLES `call_participants` WRITE;
/*!40000 ALTER TABLE `call_participants` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_participants` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `call_sessions`
--

DROP TABLE IF EXISTS `call_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_sessions` (
  `call_id` bigint NOT NULL AUTO_INCREMENT,
  `caller_id` bigint NOT NULL,
  `receiver_id` bigint NOT NULL,
  `call_type` enum('AUDIO','VIDEO') DEFAULT 'AUDIO',
  `status` enum('RINGING','ACCEPTED','REJECTED','MISSED','CANCELLED','ENDED') DEFAULT 'RINGING',
  `started_at` timestamp NULL DEFAULT NULL,
  `answered_at` timestamp NULL DEFAULT NULL,
  `ended_at` timestamp NULL DEFAULT NULL,
  `duration_seconds` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`call_id`),
  KEY `idx_caller` (`caller_id`),
  KEY `idx_receiver` (`receiver_id`),
  KEY `idx_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_sessions`
--

LOCK TABLES `call_sessions` WRITE;
/*!40000 ALTER TABLE `call_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `call_signaling_logs`
--

DROP TABLE IF EXISTS `call_signaling_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_signaling_logs` (
  `log_id` bigint NOT NULL AUTO_INCREMENT,
  `call_id` bigint NOT NULL,
  `sender_id` bigint NOT NULL,
  `receiver_id` bigint NOT NULL,
  `signal_type` enum('OFFER','ANSWER','ICE','HANGUP') NOT NULL,
  `payload` json DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`log_id`),
  KEY `fk_signal_call` (`call_id`),
  CONSTRAINT `fk_signal_call` FOREIGN KEY (`call_id`) REFERENCES `call_sessions` (`call_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `call_signaling_logs`
--

LOCK TABLES `call_signaling_logs` WRITE;
/*!40000 ALTER TABLE `call_signaling_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `call_signaling_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_call_statistics`
--

DROP TABLE IF EXISTS `user_call_statistics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_call_statistics` (
  `user_id` bigint NOT NULL,
  `total_calls` int DEFAULT '0',
  `total_outgoing_calls` int DEFAULT '0',
  `total_incoming_calls` int DEFAULT '0',
  `missed_calls` int DEFAULT '0',
  `rejected_calls` int DEFAULT '0',
  `total_call_duration_seconds` bigint DEFAULT '0',
  `longest_call_seconds` int DEFAULT '0',
  `average_call_seconds` int DEFAULT '0',
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_call_statistics`
--

LOCK TABLES `user_call_statistics` WRITE;
/*!40000 ALTER TABLE `user_call_statistics` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_call_statistics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_presence`
--

DROP TABLE IF EXISTS `user_presence`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_presence` (
  `presence_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `socket_id` varchar(255) DEFAULT NULL,
  `is_online` tinyint(1) DEFAULT '0',
  `last_seen` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`presence_id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_presence`
--

LOCK TABLES `user_presence` WRITE;
/*!40000 ALTER TABLE `user_presence` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_presence` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-05-23 19:43:40
