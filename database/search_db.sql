

DROP TABLE IF EXISTS `popular_search`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `popular_search` (
  `popular_search_id` bigint NOT NULL AUTO_INCREMENT,
  `category` varchar(100) DEFAULT NULL,
  `keyword` varchar(255) DEFAULT NULL,
  `location` point NOT NULL /*!80003 SRID 4326 */,
  `radius_km` decimal(6,2) DEFAULT NULL,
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
  `location` point NOT NULL /*!80003 SRID 4326 */,
  `radius_km` decimal(6,2) DEFAULT NULL,
  `category` varchar(100) DEFAULT NULL,
  `result_count` int DEFAULT '0',
  `searched_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`history_id`),
  SPATIAL KEY `location` (`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `search_histories`
--

LOCK TABLES `search_histories` WRITE;
/*!40000 ALTER TABLE `search_histories` DISABLE KEYS */;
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
