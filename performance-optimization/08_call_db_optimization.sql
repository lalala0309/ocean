-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: call_db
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
-- Table structure for table `call_events`
--

DROP TABLE IF EXISTS `call_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_events` (
  `call_event_id` bigint NOT NULL AUTO_INCREMENT,
  `call_session_id` bigint NOT NULL,
  `booking_id` bigint NOT NULL,
  `actor_user_id` bigint DEFAULT NULL,
  `target_user_id` bigint DEFAULT NULL,
  `event_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `from_status` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `to_status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `metadata` json DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`call_event_id`),
  KEY `idx_call_event_session` (`call_session_id`),
  KEY `idx_call_event_booking` (`booking_id`),
  KEY `idx_call_event_actor` (`actor_user_id`),
  KEY `idx_call_event_type` (`event_type`),
  KEY `idx_call_event_created_at` (`created_at`),
  CONSTRAINT `fk_call_event_session` FOREIGN KEY (`call_session_id`) REFERENCES `call_sessions` (`call_session_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `chk_call_event_from_status` CHECK (((`from_status` is null) or (`from_status` in (_utf8mb4'RINGING',_utf8mb4'ACCEPTED',_utf8mb4'REJECTED',_utf8mb4'MISSED',_utf8mb4'CANCELLED',_utf8mb4'ENDED')))),
  CONSTRAINT `chk_call_event_to_status` CHECK ((`to_status` in (_utf8mb4'RINGING',_utf8mb4'ACCEPTED',_utf8mb4'REJECTED',_utf8mb4'MISSED',_utf8mb4'CANCELLED',_utf8mb4'ENDED'))),
  CONSTRAINT `chk_call_event_type` CHECK ((`event_type` in (_utf8mb4'CALL_CREATED',_utf8mb4'CALL_ACCEPTED',_utf8mb4'CALL_REJECTED',_utf8mb4'CALL_MISSED',_utf8mb4'CALL_CANCELLED',_utf8mb4'CALL_ENDED')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Table structure for table `call_sessions`
--

DROP TABLE IF EXISTS `call_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `call_sessions` (
  `call_session_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `caller_id` bigint NOT NULL,
  `receiver_id` bigint NOT NULL,
  `call_type` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'AUDIO',
  `status` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'RINGING',
  `started_at` datetime(6) NOT NULL,
  `ring_expires_at` datetime(6) NOT NULL,
  `accepted_at` datetime(6) DEFAULT NULL,
  `ended_at` datetime(6) DEFAULT NULL,
  `ended_by_id` bigint DEFAULT NULL,
  `duration_seconds` bigint DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `version` bigint NOT NULL DEFAULT '0',
  `active_booking_id` bigint GENERATED ALWAYS AS ((case when (`status` in (_utf8mb4'RINGING',_utf8mb4'ACCEPTED')) then `booking_id` else NULL end)) STORED,
  `caller_socket_session_id` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `receiver_socket_session_id` varchar(128) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`call_session_id`),
  UNIQUE KEY `uk_call_session_active_booking` (`active_booking_id`),
  KEY `idx_call_session_created_at` (`created_at`),
  KEY `idx_call_booking` (`booking_id`),
  KEY `idx_call_caller` (`caller_id`),
  KEY `idx_call_receiver` (`receiver_id`),
  KEY `idx_call_status` (`status`),
  KEY `idx_call_ring_expires` (`ring_expires_at`),
  KEY `idx_call_booking_created` (`booking_id`,`created_at`),
  KEY `idx_call_arrival_evidence` (`booking_id`,`caller_id`,`receiver_id`,`started_at`),
  CONSTRAINT `chk_call_session_accepted_time` CHECK (((`status` <> _utf8mb4'ACCEPTED') or (`accepted_at` is not null))),
  CONSTRAINT `chk_call_session_duration` CHECK (((`duration_seconds` is null) or (`duration_seconds` >= 0))),
  CONSTRAINT `chk_call_session_ended_time` CHECK (((`status` not in (_utf8mb4'REJECTED',_utf8mb4'MISSED',_utf8mb4'CANCELLED',_utf8mb4'ENDED')) or (`ended_at` is not null))),
  CONSTRAINT `chk_call_session_participants` CHECK ((`caller_id` <> `receiver_id`)),
  CONSTRAINT `chk_call_session_status` CHECK ((`status` in (_utf8mb4'RINGING',_utf8mb4'ACCEPTED',_utf8mb4'REJECTED',_utf8mb4'MISSED',_utf8mb4'CANCELLED',_utf8mb4'ENDED'))),
  CONSTRAINT `chk_call_session_type` CHECK ((`call_type` in (_utf8mb4'AUDIO',_utf8mb4'VIDEO')))
) ENGINE=InnoDB AUTO_INCREMENT=45 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Temporary view structure for view `v_call_history`
--

DROP TABLE IF EXISTS `v_call_history`;
/*!50001 DROP VIEW IF EXISTS `v_call_history`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_call_history` AS SELECT 
 1 AS `call_session_id`,
 1 AS `booking_id`,
 1 AS `caller_id`,
 1 AS `receiver_id`,
 1 AS `call_type`,
 1 AS `status`,
 1 AS `started_at`,
 1 AS `ring_expires_at`,
 1 AS `accepted_at`,
 1 AS `ended_at`,
 1 AS `ended_by_id`,
 1 AS `duration_seconds`,
 1 AS `created_at`,
 1 AS `updated_at`,
 1 AS `status_display`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `v_call_history`
--

/*!50001 DROP VIEW IF EXISTS `v_call_history`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_0900_ai_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY DEFINER */
/*!50001 VIEW `v_call_history` AS select `cs`.`call_session_id` AS `call_session_id`,`cs`.`booking_id` AS `booking_id`,`cs`.`caller_id` AS `caller_id`,`cs`.`receiver_id` AS `receiver_id`,`cs`.`call_type` AS `call_type`,`cs`.`status` AS `status`,`cs`.`started_at` AS `started_at`,`cs`.`ring_expires_at` AS `ring_expires_at`,`cs`.`accepted_at` AS `accepted_at`,`cs`.`ended_at` AS `ended_at`,`cs`.`ended_by_id` AS `ended_by_id`,`cs`.`duration_seconds` AS `duration_seconds`,`cs`.`created_at` AS `created_at`,`cs`.`updated_at` AS `updated_at`,(case when (`cs`.`status` = 'RINGING') then 'Đang đổ chuông' when (`cs`.`status` = 'ACCEPTED') then 'Đang trong cuộc gọi' when (`cs`.`status` = 'REJECTED') then 'Đã từ chối' when (`cs`.`status` = 'MISSED') then 'Cuộc gọi nhỡ' when (`cs`.`status` = 'CANCELLED') then 'Người gọi đã hủy' when (`cs`.`status` = 'ENDED') then 'Đã kết thúc' else `cs`.`status` end) AS `status_display` from `call_sessions` `cs` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01 12:19:35
