-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: search_db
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
-- Table structure for table `popular_search`
--

DROP TABLE IF EXISTS `popular_search`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `popular_search` (
  `popular_search_id` bigint NOT NULL AUTO_INCREMENT,
  `category` varchar(100) DEFAULT NULL,
  `keyword` varchar(255) DEFAULT NULL,
  `location` point NOT NULL /*!80003 SRID 4326 */,
  `radius_km` decimal(38,2) DEFAULT NULL,
  `search_count` int DEFAULT '0',
  `date_recorded` date DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`popular_search_id`),
  SPATIAL KEY `location` (`location`),
  KEY `idx_popular_keyword_category_date` (`keyword`,`category`,`date_recorded`),
  KEY `idx_popular_date_count` (`date_recorded`,`search_count`),
  KEY `idx_popular_category_count` (`category`,`search_count`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `search_histories`
--

DROP TABLE IF EXISTS `search_histories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_histories` (
  `history_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint DEFAULT NULL,
  `keyword` varchar(255) DEFAULT NULL,
  `radius_km` decimal(38,2) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `result_count` int DEFAULT '0',
  `searched_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `history_key` varchar(64) DEFAULT NULL,
  PRIMARY KEY (`history_id`),
  KEY `idx_search_history_user_recent` (`user_id`,`searched_at`),
  KEY `idx_search_history_user_key` (`user_id`,`history_key`,`searched_at`,`history_id`)
) ENGINE=InnoDB AUTO_INCREMENT=251 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `search_history_filters`
--

DROP TABLE IF EXISTS `search_history_filters`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_history_filters` (
  `filter_id` bigint NOT NULL AUTO_INCREMENT,
  `search_id` bigint NOT NULL,
  `filter_key` varchar(100) NOT NULL,
  `filter_value` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`filter_id`),
  KEY `idx_search_filter_search_key` (`search_id`,`filter_key`),
  CONSTRAINT `fk_search_history` FOREIGN KEY (`search_id`) REFERENCES `search_histories` (`history_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=71 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `search_map_address_history`
--

DROP TABLE IF EXISTS `search_map_address_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_map_address_history` (
  `history_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint NOT NULL,
  `formatted_address` varchar(500) NOT NULL,
  `place_id` varchar(255) DEFAULT NULL,
  `latitude` decimal(10,7) NOT NULL,
  `longitude` decimal(10,7) NOT NULL,
  `location_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `selected_count` int NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `last_selected_at` datetime(6) NOT NULL,
  PRIMARY KEY (`history_id`),
  UNIQUE KEY `uk_map_address_history_user_key` (`auth_id`,`location_key`),
  KEY `idx_map_address_history_recent` (`auth_id`,`last_selected_at`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `search_map_service_history`
--

DROP TABLE IF EXISTS `search_map_service_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `search_map_service_history` (
  `history_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint NOT NULL,
  `keyword` varchar(255) DEFAULT NULL,
  `category_id` bigint DEFAULT NULL,
  `category_name` varchar(255) DEFAULT NULL,
  `search_key` char(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  `result_count` int NOT NULL DEFAULT '0',
  `search_count` int NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL,
  `last_searched_at` datetime(6) NOT NULL,
  PRIMARY KEY (`history_id`),
  UNIQUE KEY `uk_map_service_history_user_key` (`auth_id`,`search_key`),
  KEY `idx_map_service_history_recent` (`auth_id`,`last_searched_at`)
) ENGINE=InnoDB AUTO_INCREMENT=100 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping events for database 'search_db'
--

--
-- Dumping routines for database 'search_db'
--
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09 17:42:30
