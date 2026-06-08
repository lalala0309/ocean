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
  PRIMARY KEY (`auth_id`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `phone` (`phone`),
  KEY `fk_user_role` (`role_id`),
  CONSTRAINT `fk_user_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_users`
--

LOCK TABLES `auth_users` WRITE;
/*!40000 ALTER TABLE `auth_users` DISABLE KEYS */;
INSERT INTO `auth_users` VALUES (1,2,'tankietn322@gmail.com',NULL,'$2a$10$examplehashedpassword1','Tan Kiet Nguyen',NULL,NULL,'https://lh3.googleusercontent.com/a/ACg8ocIHSn-de4OfzBUt7e3vsOpqwERRmXPA4SdCHO39QYOEXEtX5rI2=s96-c','ACTIVE',1,0,NULL,'2026-05-23 12:29:35','2026-06-04 15:39:24',_binary '\Ê\0\0\0\0\05∑ƒÜ$@¢2\ÈΩuqZ@','2026-06-04 22:39:23.519544',NULL),(2,5,'lalala030904@gmail.com',NULL,'$2a$10$examplehashedpassword2','Ki·ªát Nguy·ªÖn T·∫•n',NULL,NULL,'https://lh3.googleusercontent.com/a/ACg8ocJ7u-EvZSeNMPqyVl_3UsBDM8iYYiWU-Bj2qCvIKsZyc6RlnnU=s96-c','ACTIVE',1,0,NULL,'2026-05-23 12:29:35','2026-06-06 19:37:46',_binary '\Ê\0\0\0\0\0¯b\ÌÖ$@\∆‚®óuqZ@','2026-06-07 02:37:45.796191',NULL),(5,5,'user@gmail.com','035299993','$2a$10$rpLyqiVDfK.sT9A1W9dJ/OLkWaGSghdUlHbghhf6OO1dDFFEvHcUK','haha','2026-05-21','Kh√°c','/uploads/customers/avatars/customer_5_avatar_1780776830991.jpg','ACTIVE',0,0,NULL,NULL,'2026-06-06 20:13:51',_binary '\Ê\0\0\0\0\0\ZB\≈\ÃuqZ@Iº/\‰Ü$@','2026-06-07 03:12:46.223341','/uploads/customers/covers/customer_5_cover_1780776831070.jpg'),(6,1,'admin@gmail.com','099588885','$2a$10$rpLyqiVDfK.sT9A1W9dJ/OLkWaGSghdUlHbghhf6OO1dDFFEvHcUK','Admin','2026-05-21','Nam',NULL,'ACTIVE',0,0,NULL,'2026-05-31 23:53:30','2026-05-31 23:53:30',_binary '\Ê\0\0\0\0\0	ƒß±uqZ@ƒáö…Ü$@','2026-06-07 22:15:07.484180',NULL),(7,2,'provider@gmail.com','098888585','$2a$10$rpLyqiVDfK.sT9A1W9dJ/OLkWaGSghdUlHbghhf6OO1dDFFEvHcUK','Provider','2026-05-21','Nam',NULL,'ACTIVE',0,0,NULL,'2026-05-23 12:29:35','2026-05-31 15:18:57',_binary '\Ê\0\0\0\0\0iQ?vqZ@$•Ü$@','2026-06-01 07:00:54.941005',NULL),(8,2,'nccdv@gmail.com','090009000','$2a$10$T1Akd3dZ3G7isPdoKfC/x.avVwnUrGO3WGxQVggF17ys8QEP4ZU26','hihi','2026-06-04','Nam',NULL,'ACTIVE',0,0,NULL,NULL,NULL,_binary '\Ê\0\0\0\0\0\Ïg@vqZ@	ùà$@','2026-06-03 22:59:59.214955',NULL),(9,2,'hihi@gmail.com','009599595','$2a$10$6dljkrbEGXY3E5W2FULWAuxdYkFxft0HIGjEWn48uDatq1xcJqhw2','hihi','2026-06-10','Nam',NULL,'ACTIVE',0,0,NULL,NULL,NULL,NULL,NULL,NULL),(11,2,'kietb2204944@student.ctu.edu.vn','0123456789','$2a$10$o9m/qcOnweHATJCdgBGpCON7sVAbLed4Q/TVotrY4/zVKermo/6Ty','Nguyen Tan Kiet B2204944','2026-06-05','N·ªØ','https://lh3.googleusercontent.com/a/ACg8ocL_Xtb2AfZ3FN6hXtizcrdcVbcDAvggFHiwchiIa3oBkQVqCpVD=s96-c','ACTIVE',0,0,NULL,'2026-06-03 23:32:40','2026-06-06 20:50:24',_binary '\Ê\0\0\0\0\0\œ\Ã\ﬁ{uqZ@ΩJ√Ö$@','2026-06-07 03:49:43.097117',NULL),(12,5,'ntkiet394@gmail.com',NULL,'','Tan Kiet Nguyen',NULL,NULL,'https://lh3.googleusercontent.com/a/ACg8ocLvBtfaHtfSnvvfov8TKUcPnpW8w0XWvCB7083KxxVuhE4Dog=s96-c','ACTIVE',1,0,NULL,'2026-06-06 17:09:48','2026-06-06 17:57:56',_binary '\Ê\0\0\0\0\0é4pQÖ$@∞ïvqZ@','2026-06-07 00:57:56.377201',NULL);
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

-- Dump completed on 2026-06-07 23:14:14
