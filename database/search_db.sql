-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: search_db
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
  SPATIAL KEY `location` (`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `popular_search`
--

LOCK TABLES `popular_search` WRITE;
/*!40000 ALTER TABLE `popular_search` DISABLE KEYS */;
/*!40000 ALTER TABLE `popular_search` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `recently_viewed`
--

DROP TABLE IF EXISTS `recently_viewed`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `recently_viewed` (
  `view_id` bigint NOT NULL AUTO_INCREMENT,
  `user_id` bigint NOT NULL,
  `entity_type` varchar(50) NOT NULL,
  `entity_id` bigint NOT NULL,
  `location` point NOT NULL /*!80003 SRID 4326 */,
  `view_count` int DEFAULT '1',
  `last_viewed_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`view_id`),
  SPATIAL KEY `location` (`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `recently_viewed`
--

LOCK TABLES `recently_viewed` WRITE;
/*!40000 ALTER TABLE `recently_viewed` DISABLE KEYS */;
/*!40000 ALTER TABLE `recently_viewed` ENABLE KEYS */;
UNLOCK TABLES;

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
  PRIMARY KEY (`history_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `search_histories`
--

LOCK TABLES `search_histories` WRITE;
/*!40000 ALTER TABLE `search_histories` DISABLE KEYS */;
INSERT INTO `search_histories` VALUES (2,6,'nail',NULL,NULL,0,'2026-07-24 13:33:09'),(3,6,'chăm sóc',NULL,NULL,1,'2026-07-24 13:33:19'),(4,6,'phục hồi',NULL,NULL,2,'2026-07-24 13:33:28'),(5,6,'dọn dẹp',NULL,NULL,2,'2026-07-24 16:28:29'),(6,6,'chăm sóc',NULL,NULL,3,'2026-07-25 08:38:45'),(7,6,'chăm sóc',NULL,NULL,3,'2026-07-28 18:34:24'),(8,6,'tắm',NULL,NULL,5,'2026-07-28 18:34:38'),(9,6,'tắm khô',NULL,NULL,1,'2026-07-28 18:35:00'),(10,6,'tắm khô',NULL,'1',1,'2026-07-28 18:35:10'),(11,6,'tắm khô',NULL,'2',0,'2026-07-28 18:35:11'),(12,6,'tắm khô',NULL,'3',0,'2026-07-28 18:35:12'),(13,6,'tắm khô',NULL,'4',0,'2026-07-28 18:35:13'),(14,6,'tắm khô',NULL,'5',0,'2026-07-28 18:35:15'),(15,6,'tắm khô',NULL,'6',0,'2026-07-28 18:35:16'),(16,6,'tắm khô',NULL,'8',0,'2026-07-28 18:35:19'),(17,6,'tắm khô',NULL,'7',0,'2026-07-28 18:35:19'),(18,6,'tắm khô',NULL,NULL,1,'2026-07-28 18:35:29'),(19,6,'tắm khô',NULL,NULL,1,'2026-07-28 18:35:29'),(20,6,'hỗ trợ',NULL,NULL,4,'2026-07-28 18:35:38');
/*!40000 ALTER TABLE `search_histories` ENABLE KEYS */;
UNLOCK TABLES;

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
  KEY `fk_search_history` (`search_id`),
  CONSTRAINT `fk_search_history` FOREIGN KEY (`search_id`) REFERENCES `search_histories` (`history_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `search_history_filters`
--

LOCK TABLES `search_history_filters` WRITE;
/*!40000 ALTER TABLE `search_history_filters` DISABLE KEYS */;
/*!40000 ALTER TABLE `search_history_filters` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-23 20:46:15
