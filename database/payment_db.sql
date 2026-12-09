-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: payment_db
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
-- Table structure for table `ocean_wallet`
--

DROP TABLE IF EXISTS `ocean_wallet`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet` (
  `wallet_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint NOT NULL,
  `balance` decimal(19,2) NOT NULL DEFAULT '0.00',
  `status` varchar(30) NOT NULL DEFAULT 'PENDING_ACTIVATION',
  `full_name` varchar(150) DEFAULT NULL,
  `identification_number` varchar(20) DEFAULT NULL,
  `date_of_birth` date DEFAULT NULL,
  `cccd_front_image` varchar(500) DEFAULT NULL,
  `cccd_back_image` varchar(500) DEFAULT NULL,
  `pin_hash` varchar(255) DEFAULT NULL,
  `activated_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`wallet_id`),
  UNIQUE KEY `uk_ocean_wallet_auth_id` (`auth_id`),
  UNIQUE KEY `uk_ocean_wallet_identification_number` (`identification_number`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet`
--

LOCK TABLES `ocean_wallet` WRITE;
/*!40000 ALTER TABLE `ocean_wallet` DISABLE KEYS */;
INSERT INTO `ocean_wallet` VALUES (1,36,0.00,'ACTIVE','Le Thi Nhu Y','083123456789','2004-05-11','/uploads/oceanpay/cccd/36/front_35dbd4a7-c020-4d6a-a559-6a85f19b74b5.jpg','/uploads/oceanpay/cccd/36/back_7ff1b213-0a7d-4895-ac06-1c2d06232a40.jpg','$2a$10$qhkHgXnXNnRNSl43FEn2dOtOM8VLdXzejY.dyCObd/mChO7ztPYxi','2026-10-01 13:50:46','2026-09-30 22:15:47','2026-10-01 13:50:46'),(2,43,1040000.00,'ACTIVE','Nguyễn Văn A','012345678901','2000-01-01','/uploads/oceanpay/cccd/43/front_59f5a1fe-4795-4b0b-ac90-d509fdf9ebeb.jpg','/uploads/oceanpay/cccd/43/back_8a974e97-e9da-4b67-93c5-05cebbe149db.jpg','$2a$10$dvny5DC29sYm4wzAu8M5Luy4pxxpnGrwjoTNAoBHN6/vlsJJnNwva','2026-10-03 17:58:38','2026-10-03 17:29:12','2026-10-13 22:07:12'),(3,35,1450000.00,'PENDING_ACTIVATION',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-30 13:53:30','2026-12-04 17:19:45'),(4,51,162000.00,'PENDING_ACTIVATION',NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-02 19:15:57','2026-12-02 19:15:57');
/*!40000 ALTER TABLE `ocean_wallet` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocean_wallet_bank_account`
--

DROP TABLE IF EXISTS `ocean_wallet_bank_account`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet_bank_account` (
  `bank_account_id` bigint NOT NULL AUTO_INCREMENT,
  `wallet_id` bigint NOT NULL,
  `bank_account_xid` varchar(100) NOT NULL,
  `bank_code` varchar(50) DEFAULT NULL,
  `bank_name` varchar(150) DEFAULT NULL,
  `account_number` varchar(50) DEFAULT NULL,
  `account_holder_name` varchar(150) DEFAULT NULL,
  `active` bit(1) NOT NULL DEFAULT b'1',
  `linked_at` datetime DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  PRIMARY KEY (`bank_account_id`),
  UNIQUE KEY `uk_ocean_wallet_bank_account_xid` (`bank_account_xid`),
  KEY `idx_ocean_wallet_bank_wallet_id` (`wallet_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet_bank_account`
--

LOCK TABLES `ocean_wallet_bank_account` WRITE;
/*!40000 ALTER TABLE `ocean_wallet_bank_account` DISABLE KEYS */;
INSERT INTO `ocean_wallet_bank_account` VALUES (1,2,'c4fa1df7-bf19-11f1-b21a-a6006ab65aca','MB','MBBank','0123456789','NGUYEN VAN A',_binary '\0','2026-10-03 18:01:23','2026-10-03 18:01:23','2026-10-03 21:39:00'),(2,2,'8b8ce01b-bf3c-11f1-b21a-a6006ab65aca','MB','MBBank','0123456789','NGUYEN VAN A',_binary '\0','2026-10-03 22:10:22','2026-10-03 22:10:22','2026-10-03 22:10:49'),(3,2,'9136d7e5-bf47-11f1-b21a-a6006ab65aca','MB','MBBank','0123456789','NGUYEN VAN A',_binary '','2026-10-03 23:29:13','2026-10-03 23:29:13','2026-10-03 23:29:13');
/*!40000 ALTER TABLE `ocean_wallet_bank_account` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocean_wallet_bank_link_session`
--

DROP TABLE IF EXISTS `ocean_wallet_bank_link_session`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet_bank_link_session` (
  `link_session_id` bigint NOT NULL AUTO_INCREMENT,
  `wallet_id` bigint NOT NULL,
  `link_token_xid` varchar(100) NOT NULL,
  `link_session_xid` varchar(100) DEFAULT NULL,
  `bank_account_xid` varchar(100) DEFAULT NULL,
  `status` varchar(30) NOT NULL,
  `sepay_expires_at` varchar(100) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` datetime NOT NULL,
  `completed_at` datetime DEFAULT NULL,
  PRIMARY KEY (`link_session_id`),
  UNIQUE KEY `uk_wallet_bank_link_token_xid` (`link_token_xid`),
  KEY `idx_wallet_bank_link_wallet_id` (`wallet_id`),
  KEY `idx_wallet_bank_link_session_xid` (`link_session_xid`)
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet_bank_link_session`
--

LOCK TABLES `ocean_wallet_bank_link_session` WRITE;
/*!40000 ALTER TABLE `ocean_wallet_bank_link_session` DISABLE KEYS */;
INSERT INTO `ocean_wallet_bank_link_session` VALUES (1,1,'16bb4092-70da-4e55-bd8d-77c87a522943',NULL,NULL,'PENDING','2026-10-02 20:02:30','2026-10-02 19:35:11','2026-10-02 19:35:11',NULL),(2,1,'9fd75087-31e7-4ccf-ba27-1917176073dd',NULL,NULL,'PENDING','2026-10-02 23:24:45','2026-10-02 22:57:26','2026-10-02 22:57:26',NULL),(3,1,'12a6f3f5-d41d-4399-ac98-375b8693f6f3','93343686-81db-482d-aa2b-3b30dc5a6900','aef19c10-be7c-11f1-b21a-a6006ab65aca','IDENTITY_UNAVAILABLE','2026-10-02 23:39:26','2026-10-02 23:12:07','2026-10-02 23:16:56','2026-10-02 23:16:56'),(4,1,'41ae348a-8eb8-4b19-8531-d4bdaae357c8','11373b44-2aac-44de-b60c-56857e6802ce','2ce252d1-bf12-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 17:30:28','2026-10-03 17:03:09','2026-10-03 17:33:43','2026-10-03 17:33:43'),(5,2,'64fee9e2-ee1f-497b-925f-0e877193e133','72cd51db-e127-42a6-a48e-861a454b1c3d','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 18:26:44','2026-10-03 17:59:25','2026-10-03 18:29:43','2026-10-03 18:29:43'),(6,2,'ed324cf8-c5e8-4bc5-8844-1da8dcefda1e',NULL,'c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 20:44:31','2026-10-03 20:17:12','2026-10-03 20:47:43','2026-10-03 20:47:43'),(7,2,'3e645bd3-b922-47ee-9749-69f0f5af84ca','26c8fc70-9010-490e-872d-c44403c1f0fb','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 20:46:43','2026-10-03 20:19:24','2026-10-03 20:49:44','2026-10-03 20:49:44'),(8,2,'002fe071-1085-41ff-a111-77c70a665c13',NULL,'c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 21:10:38','2026-10-03 20:43:19','2026-10-03 21:13:43','2026-10-03 21:13:43'),(9,2,'86003e03-ba9f-430b-8847-b0be207b5094','24e17143-e610-404f-8ff5-6e4588aff9db','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 21:46:51','2026-10-03 21:19:32','2026-10-03 21:49:43','2026-10-03 21:49:43'),(10,2,'9960f1fa-eab6-461e-83e6-eb9c6c66e199','0ba0e925-4566-4daa-82f9-b4aca51ce394','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 21:55:27','2026-10-03 21:28:08','2026-10-03 21:58:43','2026-10-03 21:58:43'),(11,2,'4e15db71-4adc-41c6-895c-caca57fb7e75','cac74b28-c8a9-41c7-bded-0fde79c0a02e','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 21:56:55','2026-10-03 21:29:36','2026-10-03 21:59:42','2026-10-03 21:59:42'),(12,2,'a01c3094-a6d3-4be7-adf6-be7830f9dde1','16a19771-c70a-4295-9827-6a38fca337ef','c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 21:59:27','2026-10-03 21:32:08','2026-10-03 22:02:44','2026-10-03 22:02:44'),(13,2,'d67d59dd-ab68-4390-9461-714dd4076983',NULL,'c4fa1df7-bf19-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 22:04:59','2026-10-03 21:37:41','2026-10-03 22:07:42','2026-10-03 22:07:42'),(14,2,'3c41f5fc-3040-40b2-b4b6-8fb5cc7a6886',NULL,NULL,'EXPIRED','2026-10-03 22:06:26','2026-10-03 21:39:07','2026-10-03 22:09:43','2026-10-03 22:09:43'),(15,2,'c24bad3c-8d01-468a-a637-4a6982a16d7a','2f24b9ef-e157-44a1-a34c-e12038d2c9e3','8b8ce01b-bf3c-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 22:36:01','2026-10-03 22:08:42','2026-10-03 22:39:43','2026-10-03 22:39:43'),(16,2,'b8f08bfc-8d88-4e87-8d07-fded2e68f19b',NULL,'8b8ce01b-bf3c-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 22:37:53','2026-10-03 22:10:35','2026-10-03 22:40:43','2026-10-03 22:40:43'),(17,2,'69b1be6b-2d91-4f76-b548-0ee99ba7fbf7','fa3ce789-f341-4b88-87fa-3e0d2e8de90b','539b125a-bf3d-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 22:40:57','2026-10-03 22:13:38','2026-10-03 22:43:43','2026-10-03 22:43:43'),(18,2,'fec4743d-bedd-433e-b075-c6da4bd25787','a5878643-afb1-4dc2-b98c-c7cda10499ed',NULL,'EXPIRED','2026-10-03 22:58:03','2026-10-03 22:30:44','2026-10-03 23:01:43','2026-10-03 23:01:43'),(19,2,'711089dc-4596-4422-acb7-e15e3c3c0b9b','faeea0dd-fecd-4571-b194-f3e950704af6','63a6100c-bf40-11f1-b21a-a6006ab65aca','EXPIRED','2026-10-03 22:59:00','2026-10-03 22:31:41','2026-10-03 23:01:43','2026-10-03 23:01:43'),(20,2,'a9bcc275-0b72-42f5-ac3a-0c3cdd3aa987',NULL,NULL,'PENDING','2026-10-03 23:49:12','2026-10-03 23:21:53','2026-10-03 23:21:53',NULL),(21,2,'cfe24069-e7a9-402e-8c1f-c9b0cf74c5a0','6cfae512-19cc-4a19-9730-aa36a6bd3435','27c2b733-bf47-11f1-b21a-a6006ab65aca','IDENTITY_MISMATCH','2026-10-03 23:52:17','2026-10-03 23:24:58','2026-10-03 23:26:16','2026-10-03 23:26:16'),(22,2,'bb7c0bbb-454d-4106-8e47-4c7c0e2f74d9',NULL,NULL,'PENDING','2026-10-03 23:55:12','2026-10-03 23:27:53','2026-10-03 23:27:53',NULL),(23,2,'8c1e9070-1d7b-4143-b16b-9a9fd10be1e1','ca001950-fe4e-47e2-bae8-38889d9aa982','9136d7e5-bf47-11f1-b21a-a6006ab65aca','LINKED','2026-10-03 23:55:54','2026-10-03 23:28:35','2026-10-03 23:29:13','2026-10-03 23:29:13');
/*!40000 ALTER TABLE `ocean_wallet_bank_link_session` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocean_wallet_otp`
--

DROP TABLE IF EXISTS `ocean_wallet_otp`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet_otp` (
  `otp_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint NOT NULL,
  `email` varchar(255) NOT NULL,
  `otp_code` varchar(10) NOT NULL,
  `expires_at` datetime NOT NULL,
  `verified` bit(1) NOT NULL DEFAULT b'0',
  `verified_at` datetime DEFAULT NULL,
  `attempt_count` int NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`otp_id`),
  KEY `idx_ocean_wallet_otp_auth_id` (`auth_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet_otp`
--

LOCK TABLES `ocean_wallet_otp` WRITE;
/*!40000 ALTER TABLE `ocean_wallet_otp` DISABLE KEYS */;
/*!40000 ALTER TABLE `ocean_wallet_otp` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocean_wallet_pin_reset_otp`
--

DROP TABLE IF EXISTS `ocean_wallet_pin_reset_otp`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet_pin_reset_otp` (
  `otp_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint NOT NULL,
  `email` varchar(150) NOT NULL,
  `otp_code` varchar(6) NOT NULL,
  `expires_at` datetime(6) NOT NULL,
  `attempt_count` int NOT NULL DEFAULT '0',
  `used` bit(1) NOT NULL DEFAULT b'0',
  `created_at` datetime(6) NOT NULL,
  PRIMARY KEY (`otp_id`),
  KEY `idx_wallet_pin_reset_auth` (`auth_id`),
  KEY `idx_wallet_pin_reset_email` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet_pin_reset_otp`
--

LOCK TABLES `ocean_wallet_pin_reset_otp` WRITE;
/*!40000 ALTER TABLE `ocean_wallet_pin_reset_otp` DISABLE KEYS */;
INSERT INTO `ocean_wallet_pin_reset_otp` VALUES (1,43,'JwtUser[authId=43, email=a@gmail.com, role=CUSTOMER]','482798','2026-10-10 22:21:39.816536',0,_binary '','2026-10-10 22:16:39.816536'),(2,43,'a@gmail.com','354320','2026-10-10 22:23:28.389327',0,_binary '','2026-10-10 22:18:28.390325'),(3,43,'a@gmail.com','937268','2026-10-13 14:50:03.570130',0,_binary '\0','2026-10-13 14:45:03.570130');
/*!40000 ALTER TABLE `ocean_wallet_pin_reset_otp` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ocean_wallet_transaction`
--

DROP TABLE IF EXISTS `ocean_wallet_transaction`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ocean_wallet_transaction` (
  `transaction_id` bigint NOT NULL AUTO_INCREMENT,
  `wallet_id` bigint NOT NULL,
  `transaction_type` varchar(30) NOT NULL,
  `source` varchar(30) NOT NULL,
  `status` varchar(20) NOT NULL,
  `amount` decimal(19,2) NOT NULL,
  `balance_before` decimal(19,2) DEFAULT NULL,
  `balance_after` decimal(19,2) DEFAULT NULL,
  `reference_code` varchar(150) DEFAULT NULL,
  `external_transaction_id` varchar(150) DEFAULT NULL,
  `description` varchar(500) DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `completed_at` datetime DEFAULT NULL,
  `bank_account_id` bigint DEFAULT NULL,
  `bank_code` varchar(50) DEFAULT NULL,
  `bank_name` varchar(150) DEFAULT NULL,
  `account_number` varchar(50) DEFAULT NULL,
  `account_holder_name` varchar(150) DEFAULT NULL,
  `bank_account_xid` varchar(100) DEFAULT NULL,
  PRIMARY KEY (`transaction_id`),
  UNIQUE KEY `uk_ocean_wallet_external_transaction` (`external_transaction_id`),
  KEY `idx_ocean_wallet_transaction_wallet` (`wallet_id`),
  KEY `idx_ocean_wallet_transaction_reference` (`reference_code`),
  KEY `idx_owt_type_status_created` (`transaction_type`,`status`,`created_at`),
  KEY `idx_owt_wallet_created` (`wallet_id`,`created_at`)
) ENGINE=InnoDB AUTO_INCREMENT=44 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ocean_wallet_transaction`
--

LOCK TABLES `ocean_wallet_transaction` WRITE;
/*!40000 ALTER TABLE `ocean_wallet_transaction` DISABLE KEYS */;
INSERT INTO `ocean_wallet_transaction` VALUES (1,2,'TOP_UP','QR_TRANSFER','SUCCESS',100000.00,NULL,NULL,'OTPA1E06A7196','SEPAY_100001',NULL,'2026-10-04 14:46:11',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(2,2,'TOP_UP','SEPAY_BANK','SUCCESS',200000.00,NULL,NULL,'OTP3BCFBDDA69','SEPAY_100002',NULL,'2026-10-04 14:49:21',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(3,2,'TOP_UP','QR_TRANSFER','EXPIRED',120000.00,NULL,NULL,'OTP9BD26D154A',NULL,NULL,'2026-10-04 15:29:22',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(4,2,'TOP_UP','QR_TRANSFER','SUCCESS',120000.00,NULL,NULL,'OTPDB7D79DEDB','SEPAY_35801',NULL,'2026-10-04 23:12:07',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(5,2,'TOP_UP','QR_TRANSFER','EXPIRED',150000.00,NULL,NULL,'OTPC3BC760B9B',NULL,NULL,'2026-10-04 23:24:30',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(6,2,'TOP_UP','QR_TRANSFER','EXPIRED',130000.00,NULL,NULL,'OTPA5ABF7F78C',NULL,NULL,'2026-10-04 23:27:27',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(7,2,'TOP_UP','SEPAY_BANK','SUCCESS',100000.00,NULL,NULL,'OTPE54F1188F8','SEPAY_36050',NULL,'2026-10-05 20:22:25',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(8,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP7AF2BA1F74',NULL,NULL,'2026-10-05 20:28:37',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(9,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP6123B20CDC',NULL,NULL,'2026-10-05 20:28:50',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(10,2,'TOP_UP','QR_TRANSFER','SUCCESS',100000.00,NULL,NULL,'OTP161EBB2123','SEPAY_36067',NULL,'2026-10-05 21:14:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(11,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP34696876EB',NULL,NULL,'2026-10-06 15:59:33',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(12,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP3D2151FB46',NULL,NULL,'2026-10-06 18:13:31',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(13,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP2AB61159DB',NULL,NULL,'2026-10-06 18:16:25',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(14,2,'TOP_UP','QR_TRANSFER','SUCCESS',200000.00,NULL,NULL,'OTP8F32FEA73F','SEPAY_990001',NULL,'2026-10-06 18:16:42',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(15,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP060EB7D031',NULL,NULL,'2026-10-06 18:22:26',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(16,2,'TOP_UP','QR_TRANSFER','SUCCESS',100000.00,NULL,NULL,'OTPDE0FD11714','SEPAY_990003',NULL,'2026-10-06 18:23:44',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(17,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP17AA995197',NULL,NULL,'2026-10-06 22:04:32',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(18,2,'TOP_UP','QR_TRANSFER','SUCCESS',100000.00,NULL,NULL,'OTPE6563E126F','SEPAY_36819',NULL,'2026-10-08 14:59:57',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(19,2,'TOP_UP','QR_TRANSFER','SUCCESS',50000.00,NULL,NULL,'OTPAA16ED7D53','SEPAY_36822',NULL,'2026-10-08 15:08:29',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(20,2,'TOP_UP','QR_TRANSFER','SUCCESS',10000.00,NULL,NULL,'OTPAA1DD6E716','SEPAY_36834',NULL,'2026-10-08 16:01:07',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(21,2,'TOP_UP','QR_TRANSFER','SUCCESS',10000.00,NULL,NULL,'OTP64A589EEC6','SEPAY_36841',NULL,'2026-10-08 16:15:07',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(22,2,'TOP_UP','QR_TRANSFER','SUCCESS',10000.00,NULL,NULL,'OTP74F7598A34','SEPAY_36842',NULL,'2026-10-08 16:17:00',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(23,2,'TOP_UP','QR_TRANSFER','SUCCESS',10000.00,NULL,NULL,'OTPA251A6D0ED','SEPAY_36850',NULL,'2026-10-08 16:43:14',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(24,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWD0C6BCCC721',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 18:00:55','2026-10-10 18:00:58',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(25,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWDF18B5D9122',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 22:23:57','2026-10-10 22:24:00',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(26,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWD787F387ADF',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 22:24:27','2026-10-10 22:24:28',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(27,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWD8F4F5E14A1',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 22:27:30','2026-10-10 22:27:31',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(28,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWD157A66744C',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 22:28:07','2026-10-10 22:28:08',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(29,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWD47E990FECF',NULL,'Rút tiền thất bại: SePay tạo giao dịch giả lập thất bại. HTTP 404 NOT_FOUND - {\"code\":404,\"message\":\"Bank account not found\"}','2026-10-10 22:28:31','2026-10-10 22:28:32',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(30,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1110000.00,1110000.00,'OWDAEB55173D8',NULL,'Rút tiền OceanPay thất bại: Hủy giao dịch test cũ','2026-10-13 14:47:09','2026-10-13 16:19:41',3,'MB','MBBank','0123456789','NGUYEN VAN A',NULL),(31,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1110000.00,1100000.00,'OWDEED1003463','SEPAY_BANKHUB_TEST_WITHDRAW_31','Rút tiền OceanPay thành công','2026-10-13 16:19:48','2026-10-13 16:52:08',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(32,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1100000.00,1090000.00,'OWD49FED56575','SEPAY_BANKHUB_54f52c1e-c6ec-11f1-b21a-a6006ab65aca','Rút tiền OceanPay thành công','2026-10-13 16:56:17','2026-10-13 17:21:26',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(33,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1090000.00,1080000.00,'OWDBE928E9A12','SEPAY_BANKHUB_f67a6fe1-c6ef-11f1-b21a-a6006ab65aca','Rút tiền OceanPay thành công','2026-10-13 17:22:17','2026-10-13 17:31:09',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(34,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1080000.00,1070000.00,'OWDB04C49AB82','SEPAY_BANKHUB_4618e8e9-c6f1-11f1-b21a-a6006ab65aca','Rút tiền OceanPay thành công','2026-10-13 17:31:40','2026-10-13 17:37:35',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(35,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1070000.00,1060000.00,'OWD3DCE0C7427','SEPAY_BANKHUB_354b6d18-c6f2-11f1-b21a-a6006ab65aca','Rút tiền OceanPay thành công','2026-10-13 17:38:21','2026-10-13 17:44:41',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(36,2,'WITHDRAW','SEPAY_BANK','SUCCESS',10000.00,1060000.00,1050000.00,'OWDA4492FDEC0','SEPAY_BANKHUB_27d03c78-c6f3-11f1-b21a-a6006ab65aca','Rút tiền OceanPay thành công','2026-10-13 17:45:05','2026-10-13 18:13:33',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(37,2,'WITHDRAW','SEPAY_BANK','FAILED',10000.00,1050000.00,1050000.00,'OWD20908B4985',NULL,'Rút tiền OceanPay thất bại: Hủy giao dịch test cũ','2026-10-13 18:20:47','2026-10-13 22:03:52',3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(38,2,'TOP_UP','QR_TRANSFER','EXPIRED',100000.00,NULL,NULL,'OTP17DE7D1DAC',NULL,NULL,'2026-10-13 21:36:17',NULL,NULL,NULL,NULL,NULL,NULL,NULL),(39,2,'WITHDRAW','SEPAY_BANK','PENDING',10000.00,1050000.00,1040000.00,'OWD9A4CF35D28',NULL,'Rút tiền OceanPay','2026-10-13 22:07:12',NULL,3,'MB','MBBank','0123456789','NGUYEN VAN A','9136d7e5-bf47-11f1-b21a-a6006ab65aca'),(40,3,'RECEIVE','OCEAN_PAYMENT','SUCCESS',1800000.00,0.00,1800000.00,'OCEAN-PO-59F8F70DA1','OCEAN-PO-59F8F70DA1','Nhận tiền đơn #65 (đã trừ phí sàn)','2026-11-30 13:53:30','2026-11-30 13:53:30',NULL,NULL,NULL,NULL,NULL,NULL),(41,4,'RECEIVE','OCEAN_PAYMENT','SUCCESS',162000.00,0.00,162000.00,'OCEAN-PO-41741B7553','OCEAN-PO-41741B7553','Nhận tiền đơn #67 (đã trừ phí sàn)','2026-12-02 19:15:57','2026-12-02 19:15:57',NULL,NULL,NULL,NULL,NULL,NULL),(42,3,'ADJUSTMENT','SYSTEM','SUCCESS',200000.00,1800000.00,1600000.00,'OCEAN-PO-19E3B05D1E','OCEAN-PO-19E3B05D1E','Phí sàn đơn tiền mặt #66','2026-12-04 17:09:01','2026-12-04 17:09:01',NULL,NULL,NULL,NULL,NULL,NULL),(43,3,'ADJUSTMENT','SYSTEM','SUCCESS',150000.00,1600000.00,1450000.00,'OCEAN-PO-7D99E3109C','OCEAN-PO-7D99E3109C','Phí sàn đơn tiền mặt #24','2026-12-04 17:19:45','2026-12-04 17:19:45',NULL,NULL,NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `ocean_wallet_transaction` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_notification_outbox`
--

DROP TABLE IF EXISTS `payment_notification_outbox`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_notification_outbox` (
  `id` bigint NOT NULL AUTO_INCREMENT,
  `event_id` varchar(36) NOT NULL,
  `dedup_key` varchar(150) NOT NULL,
  `recipient_user_id` bigint NOT NULL,
  `event_type` varchar(100) NOT NULL,
  `reference_type` varchar(50) NOT NULL,
  `reference_id` bigint NOT NULL,
  `payload` longtext NOT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'PENDING',
  `retry_count` int NOT NULL DEFAULT '0',
  `next_retry_at` datetime(6) NOT NULL,
  `created_at` datetime(6) NOT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `last_error` text,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_payment_notification_event` (`event_id`),
  UNIQUE KEY `uk_payment_notification_dedup` (`dedup_key`),
  KEY `idx_payment_notification_pending` (`status`,`next_retry_at`)
) ENGINE=InnoDB AUTO_INCREMENT=52 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_notification_outbox`
--

LOCK TABLES `payment_notification_outbox` WRITE;
/*!40000 ALTER TABLE `payment_notification_outbox` DISABLE KEYS */;
INSERT INTO `payment_notification_outbox` VALUES (1,'2542cc0e-9931-4cbf-a805-bf8dacf3cd18','PAYMENT:32:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',19,'{\"recipientUserId\":36,\"eventId\":\"2542cc0e-9931-4cbf-a805-bf8dacf3cd18\",\"occurredAt\":\"2026-10-25T21:52:43.429937\",\"data\":{\"expiredAt\":\"2026-10-25T22:07:43.199545600\",\"amount\":2000000,\"paymentId\":32,\"paymentMethod\":\"SEPAY\",\"bookingId\":19,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":19}','SENT',0,'2026-10-25 21:52:43.429937','2026-10-25 21:52:43.429937','2026-10-25 21:52:49.148121',NULL),(2,'21e90662-b540-4299-abc3-d980f7515454','PAYMENT:32:PAYMENT_EXPIRED',36,'PAYMENT_EXPIRED','BOOKING',19,'{\"recipientUserId\":36,\"eventId\":\"21e90662-b540-4299-abc3-d980f7515454\",\"occurredAt\":\"2026-10-25T22:08:40.782437900\",\"data\":{\"expiredAt\":\"2026-10-25T22:07:43.199546\",\"amount\":2000000.00,\"paymentId\":32,\"paymentMethod\":\"SEPAY\",\"bookingId\":19,\"paymentStatus\":\"EXPIRED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_EXPIRED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":19}','SENT',0,'2026-10-25 22:08:40.782438','2026-10-25 22:08:40.782438','2026-10-25 22:08:44.748267',NULL),(3,'fbde2002-d429-4805-8194-7c38d3339f70','PAYMENT:33:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',20,'{\"recipientUserId\":36,\"eventId\":\"fbde2002-d429-4805-8194-7c38d3339f70\",\"occurredAt\":\"2026-10-26T15:23:24.433219100\",\"data\":{\"expiredAt\":\"2026-10-26T15:38:24.230778300\",\"amount\":1500000,\"paymentId\":33,\"paymentMethod\":\"SEPAY\",\"bookingId\":20,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":20}','SENT',0,'2026-10-26 15:23:24.433219','2026-10-26 15:23:24.433219','2026-10-26 15:23:26.791880',NULL),(4,'f460652d-6914-45b9-b668-8e12c65d21c7','PAYMENT:34:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',21,'{\"recipientUserId\":36,\"eventId\":\"f460652d-6914-45b9-b668-8e12c65d21c7\",\"occurredAt\":\"2026-10-26T16:08:23.993685100\",\"data\":{\"expiredAt\":\"2026-10-26T16:23:23.946290100\",\"amount\":2000000,\"paymentId\":34,\"paymentMethod\":\"SEPAY\",\"bookingId\":21,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":21}','SENT',0,'2026-10-26 16:08:23.993685','2026-10-26 16:08:23.993685','2026-10-26 16:08:25.235879',NULL),(5,'fa9543de-1650-4433-8513-4ec0e842c2f5','PAYMENT:34:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',21,'{\"recipientUserId\":36,\"eventId\":\"fa9543de-1650-4433-8513-4ec0e842c2f5\",\"occurredAt\":\"2026-10-26T16:18:54.689548600\",\"data\":{\"expiredAt\":\"2026-10-26T16:23:23.946290\",\"amount\":2000000.00,\"paymentId\":34,\"paymentMethod\":\"SEPAY\",\"bookingId\":21,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":21}','SENT',0,'2026-10-26 16:18:54.689549','2026-10-26 16:18:54.689549','2026-10-26 16:18:57.313441',NULL),(6,'d6a3d04d-d721-49f7-8476-3f977d39feae','PAYMENT:35:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',22,'{\"recipientUserId\":36,\"eventId\":\"d6a3d04d-d721-49f7-8476-3f977d39feae\",\"occurredAt\":\"2026-10-26T17:45:41.051692800\",\"data\":{\"expiredAt\":\"2026-10-26T18:00:40.997386700\",\"amount\":2000000,\"paymentId\":35,\"paymentMethod\":\"SEPAY\",\"bookingId\":22,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":22}','SENT',0,'2026-10-26 17:45:41.051693','2026-10-26 17:45:41.051693','2026-10-26 17:45:42.224310',NULL),(7,'0d015be8-6fd8-4c1f-9136-b7fb0d226a49','PAYMENT:35:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',22,'{\"recipientUserId\":36,\"eventId\":\"0d015be8-6fd8-4c1f-9136-b7fb0d226a49\",\"occurredAt\":\"2026-10-26T17:47:39.539199200\",\"data\":{\"expiredAt\":\"2026-10-26T18:00:40.997387\",\"amount\":2000000.00,\"paymentId\":35,\"paymentMethod\":\"SEPAY\",\"bookingId\":22,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":22}','SENT',0,'2026-10-26 17:47:39.539199','2026-10-26 17:47:39.539199','2026-10-26 17:47:44.651819',NULL),(8,'35c0048e-b4fc-4af2-89a1-9a2efa6d38f1','PAYMENT:38:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',25,'{\"recipientUserId\":36,\"eventId\":\"35c0048e-b4fc-4af2-89a1-9a2efa6d38f1\",\"occurredAt\":\"2026-10-28T22:59:52.783065500\",\"data\":{\"expiredAt\":\"2026-10-28T23:14:52.608389300\",\"amount\":1500000,\"paymentId\":38,\"paymentMethod\":\"SEPAY\",\"bookingId\":25,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":25}','SENT',0,'2026-10-28 22:59:52.783066','2026-10-28 22:59:52.783066','2026-10-28 22:59:57.864539',NULL),(9,'ed2549c3-d5f5-47c1-a893-0c5cfe7b72de','PAYMENT:38:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',25,'{\"recipientUserId\":36,\"eventId\":\"ed2549c3-d5f5-47c1-a893-0c5cfe7b72de\",\"occurredAt\":\"2026-10-28T23:00:18.639654800\",\"data\":{\"expiredAt\":\"2026-10-28T23:14:52.608389\",\"amount\":1500000.00,\"paymentId\":38,\"paymentMethod\":\"SEPAY\",\"bookingId\":25,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":25}','SENT',0,'2026-10-28 23:00:18.639655','2026-10-28 23:00:18.639655','2026-10-28 23:00:23.143492',NULL),(10,'034ba245-5445-4c95-947c-9afa49c059b2','PAYMENT:39:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',26,'{\"recipientUserId\":36,\"eventId\":\"034ba245-5445-4c95-947c-9afa49c059b2\",\"occurredAt\":\"2026-10-29T16:54:58.488090400\",\"data\":{\"expiredAt\":\"2026-10-29T17:09:58.261094900\",\"amount\":1500000,\"paymentId\":39,\"paymentMethod\":\"SEPAY\",\"bookingId\":26,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":26}','SENT',0,'2026-10-29 16:54:58.488090','2026-10-29 16:54:58.488090','2026-10-29 16:55:01.031167',NULL),(11,'257580ce-8625-44ce-bc4e-68cb4e23b7b5','PAYMENT:39:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',26,'{\"recipientUserId\":36,\"eventId\":\"257580ce-8625-44ce-bc4e-68cb4e23b7b5\",\"occurredAt\":\"2026-10-29T17:06:28.661448800\",\"data\":{\"expiredAt\":\"2026-10-29T17:09:58.261095\",\"amount\":1500000.00,\"paymentId\":39,\"paymentMethod\":\"SEPAY\",\"bookingId\":26,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":26}','SENT',0,'2026-10-29 17:06:28.661449','2026-10-29 17:06:28.661449','2026-10-29 17:06:32.876404',NULL),(12,'7beb5816-250a-42c6-847c-7f72aada0742','PAYMENT:40:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',27,'{\"recipientUserId\":36,\"eventId\":\"7beb5816-250a-42c6-847c-7f72aada0742\",\"occurredAt\":\"2026-10-30T21:42:11.769957600\",\"data\":{\"expiredAt\":\"2026-10-30T21:57:11.600160\",\"amount\":2000000,\"paymentId\":40,\"paymentMethod\":\"SEPAY\",\"bookingId\":27,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":27}','SENT',0,'2026-10-30 21:42:11.769958','2026-10-30 21:42:11.769958','2026-10-30 21:42:16.570477',NULL),(13,'d2927015-acb5-4d53-b02d-dc88f737dd8d','PAYMENT:40:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',27,'{\"recipientUserId\":36,\"eventId\":\"d2927015-acb5-4d53-b02d-dc88f737dd8d\",\"occurredAt\":\"2026-10-30T21:53:04.909811700\",\"data\":{\"expiredAt\":\"2026-10-30T21:57:11.600160\",\"amount\":2000000.00,\"paymentId\":40,\"paymentMethod\":\"SEPAY\",\"bookingId\":27,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":27}','SENT',0,'2026-10-30 21:53:04.909812','2026-10-30 21:53:04.909812','2026-10-30 21:53:08.934740',NULL),(14,'7071f1cb-bc42-45b1-b8a6-f51b41614321','REFUND:12:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',27,'{\"recipientUserId\":36,\"eventId\":\"7071f1cb-bc42-45b1-b8a6-f51b41614321\",\"occurredAt\":\"2026-10-30T21:55:29.282714900\",\"data\":{\"amount\":2000000.00,\"paymentId\":40,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":27,\"refundId\":12,\"refundCode\":\"OCEAN-REF-3D56EDAD0B\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":27}','SENT',0,'2026-10-30 21:55:29.282715','2026-10-30 21:55:29.282715','2026-10-30 21:55:29.432676',NULL),(15,'09280850-e448-47e4-a8b4-0f02a3de9366','REFUND:12:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',27,'{\"recipientUserId\":36,\"eventId\":\"09280850-e448-47e4-a8b4-0f02a3de9366\",\"occurredAt\":\"2026-10-30T21:55:34.757503600\",\"data\":{\"amount\":2000000.00,\"paymentId\":40,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-9Z31-DWDJ-RFWH\",\"bookingId\":27,\"refundId\":12,\"refundCode\":\"OCEAN-REF-3D56EDAD0B\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":27}','SENT',0,'2026-10-30 21:55:34.757504','2026-10-30 21:55:34.757504','2026-10-30 21:55:34.858663',NULL),(16,'9f40eee1-2ea3-458f-999b-583c02dd62b5','PAYMENT:49:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',36,'{\"recipientUserId\":36,\"eventId\":\"9f40eee1-2ea3-458f-999b-583c02dd62b5\",\"occurredAt\":\"2026-11-03T23:00:48.440821700\",\"data\":{\"expiredAt\":\"2026-11-03T23:15:48.394386300\",\"amount\":2000000.00,\"paymentId\":49,\"paymentMethod\":\"SEPAY\",\"bookingId\":36,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":36}','SENT',0,'2026-11-03 23:00:48.440822','2026-11-03 23:00:48.440822','2026-11-03 23:00:52.700811',NULL),(17,'c6c9a704-a83d-4738-9e12-3e7209ad870c','PAYMENT:49:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',36,'{\"recipientUserId\":36,\"eventId\":\"c6c9a704-a83d-4738-9e12-3e7209ad870c\",\"occurredAt\":\"2026-11-03T23:01:09.165646400\",\"data\":{\"expiredAt\":\"2026-11-03T23:15:48.394386\",\"amount\":2000000.00,\"paymentId\":49,\"paymentMethod\":\"SEPAY\",\"bookingId\":36,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":36}','SENT',0,'2026-11-03 23:01:09.165646','2026-11-03 23:01:09.165646','2026-11-03 23:01:12.900525',NULL),(18,'a16af576-735a-4ddf-92a8-a2e98fddba23','PAYMENT:50:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',37,'{\"recipientUserId\":36,\"eventId\":\"a16af576-735a-4ddf-92a8-a2e98fddba23\",\"occurredAt\":\"2026-11-04T11:38:38.819753800\",\"data\":{\"expiredAt\":\"2026-11-04T11:53:38.737531600\",\"amount\":2000000.00,\"paymentId\":50,\"paymentMethod\":\"SEPAY\",\"bookingId\":37,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":37}','SENT',0,'2026-11-04 11:38:38.819754','2026-11-04 11:38:38.819754','2026-11-04 11:38:43.847774',NULL),(19,'99efc50f-b7b5-4b0f-a4db-1ab9d9694499','PAYMENT:50:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',37,'{\"recipientUserId\":36,\"eventId\":\"99efc50f-b7b5-4b0f-a4db-1ab9d9694499\",\"occurredAt\":\"2026-11-04T11:39:19.349411300\",\"data\":{\"expiredAt\":\"2026-11-04T11:53:38.737532\",\"amount\":2000000.00,\"paymentId\":50,\"paymentMethod\":\"SEPAY\",\"bookingId\":37,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":37}','SENT',0,'2026-11-04 11:39:19.349411','2026-11-04 11:39:19.349411','2026-11-04 11:39:24.119781',NULL),(20,'1602d901-911a-476d-8708-c56d4172fd40','REFUND:13:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',37,'{\"recipientUserId\":36,\"eventId\":\"1602d901-911a-476d-8708-c56d4172fd40\",\"occurredAt\":\"2026-11-04T11:42:25.764541400\",\"data\":{\"amount\":2000000.00,\"paymentId\":50,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":37,\"refundId\":13,\"refundCode\":\"OCEAN-REF-6649D48806\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":37}','SENT',0,'2026-11-04 11:42:25.764541','2026-11-04 11:42:25.764541','2026-11-04 11:42:29.643223',NULL),(21,'7b60cf67-166c-4790-a6a2-0f4507ed13c8','REFUND:13:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',37,'{\"recipientUserId\":36,\"eventId\":\"7b60cf67-166c-4790-a6a2-0f4507ed13c8\",\"occurredAt\":\"2026-11-04T11:42:35.348033900\",\"data\":{\"amount\":2000000.00,\"paymentId\":50,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-1PH8-GTQ8-D409\",\"bookingId\":37,\"refundId\":13,\"refundCode\":\"OCEAN-REF-6649D48806\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":37}','SENT',0,'2026-11-04 11:42:35.348034','2026-11-04 11:42:35.348034','2026-11-04 11:42:35.451352',NULL),(22,'5b358386-f0bf-4b41-9790-67318ef48768','PAYMENT:60:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',47,'{\"recipientUserId\":36,\"eventId\":\"5b358386-f0bf-4b41-9790-67318ef48768\",\"occurredAt\":\"2026-11-13T18:31:10.557621700\",\"data\":{\"expiredAt\":\"2026-11-13T18:46:10.285057200\",\"amount\":1300000.00,\"paymentId\":60,\"paymentMethod\":\"SEPAY\",\"bookingId\":47,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":47}','SENT',0,'2026-11-13 18:31:10.557622','2026-11-13 18:31:10.557622','2026-11-13 18:31:13.761206',NULL),(23,'2321129b-4eaf-4ef2-85ac-67cfe59b0492','PAYMENT:60:PAYMENT_EXPIRED',36,'PAYMENT_EXPIRED','BOOKING',47,'{\"recipientUserId\":36,\"eventId\":\"2321129b-4eaf-4ef2-85ac-67cfe59b0492\",\"occurredAt\":\"2026-11-13T18:46:53.442798200\",\"data\":{\"expiredAt\":\"2026-11-13T18:46:10.285057\",\"amount\":1300000.00,\"paymentId\":60,\"paymentMethod\":\"SEPAY\",\"bookingId\":47,\"paymentStatus\":\"EXPIRED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_EXPIRED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":47}','SENT',0,'2026-11-13 18:46:53.442798','2026-11-13 18:46:53.442798','2026-11-13 18:46:56.468940',NULL),(24,'7f9dfaad-8723-4394-98ae-acdcfe6928c7','PAYMENT:63:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',50,'{\"recipientUserId\":36,\"eventId\":\"7f9dfaad-8723-4394-98ae-acdcfe6928c7\",\"occurredAt\":\"2026-11-13T20:48:05.384890100\",\"data\":{\"expiredAt\":\"2026-11-13T21:03:05.339119600\",\"amount\":1300000.00,\"paymentId\":63,\"paymentMethod\":\"SEPAY\",\"bookingId\":50,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":50}','SENT',0,'2026-11-13 20:48:05.384890','2026-11-13 20:48:05.384890','2026-11-13 20:48:09.257794',NULL),(25,'61fc5595-923d-450f-b44b-fe4ca090c05a','PAYMENT:63:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',50,'{\"recipientUserId\":36,\"eventId\":\"61fc5595-923d-450f-b44b-fe4ca090c05a\",\"occurredAt\":\"2026-11-13T20:48:30.264886500\",\"data\":{\"expiredAt\":\"2026-11-13T21:03:05.339120\",\"amount\":1300000.00,\"paymentId\":63,\"paymentMethod\":\"SEPAY\",\"bookingId\":50,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":50}','SENT',0,'2026-11-13 20:48:30.264887','2026-11-13 20:48:30.264887','2026-11-13 20:48:34.438701',NULL),(26,'9612e3af-b376-48e1-afbe-300654c9cb04','REFUND:14:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',50,'{\"recipientUserId\":36,\"eventId\":\"9612e3af-b376-48e1-afbe-300654c9cb04\",\"occurredAt\":\"2026-11-13T21:11:40.691842900\",\"data\":{\"amount\":1300000.00,\"paymentId\":63,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":50,\"refundId\":14,\"refundCode\":\"OCEAN-REF-18A5F60B80\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":50}','SENT',0,'2026-11-13 21:11:40.691843','2026-11-13 21:11:40.691843','2026-11-13 21:11:44.549177',NULL),(27,'a57593c8-01aa-4fe6-b1c4-dcc8257ecfad','REFUND:14:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',50,'{\"recipientUserId\":36,\"eventId\":\"a57593c8-01aa-4fe6-b1c4-dcc8257ecfad\",\"occurredAt\":\"2026-11-13T21:11:51.070672600\",\"data\":{\"amount\":1300000.00,\"paymentId\":63,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-JWQ5-NNPV-8B7D\",\"bookingId\":50,\"refundId\":14,\"refundCode\":\"OCEAN-REF-18A5F60B80\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":50}','SENT',0,'2026-11-13 21:11:51.070673','2026-11-13 21:11:51.070673','2026-11-13 21:11:51.178943',NULL),(28,'3b552468-9d24-417c-929a-3159c2687fcb','PAYMENT:64:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',51,'{\"recipientUserId\":36,\"eventId\":\"3b552468-9d24-417c-929a-3159c2687fcb\",\"occurredAt\":\"2026-11-13T22:05:27.803828900\",\"data\":{\"expiredAt\":\"2026-11-13T22:20:27.596246\",\"amount\":1300000.00,\"paymentId\":64,\"paymentMethod\":\"SEPAY\",\"bookingId\":51,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":51}','SENT',0,'2026-11-13 22:05:27.803829','2026-11-13 22:05:27.803829','2026-11-13 22:05:30.475950',NULL),(29,'43510914-7856-4c1b-81fd-47110609288f','PAYMENT:64:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',51,'{\"recipientUserId\":36,\"eventId\":\"43510914-7856-4c1b-81fd-47110609288f\",\"occurredAt\":\"2026-11-13T22:05:55.444738300\",\"data\":{\"expiredAt\":\"2026-11-13T22:20:27.596246\",\"amount\":1300000.00,\"paymentId\":64,\"paymentMethod\":\"SEPAY\",\"bookingId\":51,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":51}','SENT',0,'2026-11-13 22:05:55.444738','2026-11-13 22:05:55.444738','2026-11-13 22:05:55.660744',NULL),(30,'f0f314d6-0602-45fe-a829-6ca2a46e94b4','REFUND:15:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',51,'{\"recipientUserId\":36,\"eventId\":\"f0f314d6-0602-45fe-a829-6ca2a46e94b4\",\"occurredAt\":\"2026-11-13T22:06:59.398693300\",\"data\":{\"amount\":1300000.00,\"paymentId\":64,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":51,\"refundId\":15,\"refundCode\":\"OCEAN-REF-A3AFA9C5C3\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":51}','SENT',0,'2026-11-13 22:06:59.398693','2026-11-13 22:06:59.398693','2026-11-13 22:07:00.914017',NULL),(31,'8439d4e9-0732-4872-886f-7c18ef9894f2','REFUND:15:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',51,'{\"recipientUserId\":36,\"eventId\":\"8439d4e9-0732-4872-886f-7c18ef9894f2\",\"occurredAt\":\"2026-11-13T22:07:09.007166800\",\"data\":{\"amount\":1300000.00,\"paymentId\":64,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-QBFV-DG2V-NCDW\",\"bookingId\":51,\"refundId\":15,\"refundCode\":\"OCEAN-REF-A3AFA9C5C3\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":51}','SENT',0,'2026-11-13 22:07:09.007167','2026-11-13 22:07:09.007167','2026-11-13 22:07:11.013721',NULL),(32,'9fb323f0-c482-46e9-9a32-cb2cc306d36b','PAYMENT:65:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',53,'{\"recipientUserId\":36,\"eventId\":\"9fb323f0-c482-46e9-9a32-cb2cc306d36b\",\"occurredAt\":\"2026-11-16T13:54:59.188835100\",\"data\":{\"expiredAt\":\"2026-11-16T14:09:58.981966300\",\"amount\":2000000.00,\"paymentId\":65,\"paymentMethod\":\"SEPAY\",\"bookingId\":53,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":53}','SENT',0,'2026-11-16 13:54:59.188835','2026-11-16 13:54:59.188835','2026-11-16 13:55:04.530604',NULL),(33,'4ea6a1d4-d317-4646-b44a-73e25d02cfd0','PAYMENT:65:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',53,'{\"recipientUserId\":36,\"eventId\":\"4ea6a1d4-d317-4646-b44a-73e25d02cfd0\",\"occurredAt\":\"2026-11-16T13:55:16.347478500\",\"data\":{\"expiredAt\":\"2026-11-16T14:09:58.981966\",\"amount\":2000000.00,\"paymentId\":65,\"paymentMethod\":\"SEPAY\",\"bookingId\":53,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":53}','SENT',0,'2026-11-16 13:55:16.347479','2026-11-16 13:55:16.347479','2026-11-16 13:55:19.865672',NULL),(34,'eca1609b-f580-49f9-9388-218f7831d79b','REFUND:16:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',53,'{\"recipientUserId\":36,\"eventId\":\"eca1609b-f580-49f9-9388-218f7831d79b\",\"occurredAt\":\"2026-11-16T13:55:32.130933400\",\"data\":{\"amount\":2000000.00,\"paymentId\":65,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":53,\"refundId\":16,\"refundCode\":\"OCEAN-REF-74EB35BBCC\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":53}','SENT',0,'2026-11-16 13:55:32.130933','2026-11-16 13:55:32.130933','2026-11-16 13:55:36.215005',NULL),(35,'6ab7afd9-c6ea-4468-b5f0-9510a99fa351','REFUND:16:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',53,'{\"recipientUserId\":36,\"eventId\":\"6ab7afd9-c6ea-4468-b5f0-9510a99fa351\",\"occurredAt\":\"2026-11-16T13:55:36.102260500\",\"data\":{\"amount\":2000000.00,\"paymentId\":65,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-XG6W-P4HD-BSEW\",\"bookingId\":53,\"refundId\":16,\"refundCode\":\"OCEAN-REF-74EB35BBCC\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":53}','SENT',0,'2026-11-16 13:55:36.102261','2026-11-16 13:55:36.102261','2026-11-16 13:55:36.274015',NULL),(36,'bee1c931-4d60-4e35-9b08-aafc53c16cef','PAYMENT:71:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',61,'{\"recipientUserId\":36,\"eventId\":\"bee1c931-4d60-4e35-9b08-aafc53c16cef\",\"occurredAt\":\"2026-11-28T21:25:39.770123100\",\"data\":{\"expiredAt\":\"2026-11-28T21:40:39.742519200\",\"amount\":2000000.00,\"paymentId\":71,\"paymentMethod\":\"SEPAY\",\"bookingId\":61,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":61}','SENT',0,'2026-11-28 21:25:39.770123','2026-11-28 21:25:39.770123','2026-11-28 21:25:41.616490',NULL),(37,'e97e0611-278b-4eda-90e5-b9b45fce3ba8','PAYMENT:71:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',61,'{\"recipientUserId\":36,\"eventId\":\"e97e0611-278b-4eda-90e5-b9b45fce3ba8\",\"occurredAt\":\"2026-11-28T21:27:12.463197500\",\"data\":{\"expiredAt\":\"2026-11-28T21:40:39.742519\",\"amount\":2000000.00,\"paymentId\":71,\"paymentMethod\":\"SEPAY\",\"bookingId\":61,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":61}','SENT',0,'2026-11-28 21:27:12.463198','2026-11-28 21:27:12.463198','2026-11-28 21:27:16.975356',NULL),(38,'f077a341-4a1e-4fa8-b832-64ef308a6e2f','REFUND:17:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',61,'{\"recipientUserId\":36,\"eventId\":\"f077a341-4a1e-4fa8-b832-64ef308a6e2f\",\"occurredAt\":\"2026-11-28T21:57:25.240576900\",\"data\":{\"amount\":2000000.00,\"paymentId\":71,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":61,\"refundId\":17,\"refundCode\":\"OCEAN-REF-7FBB4E4649\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":61}','SENT',0,'2026-11-28 21:57:25.240577','2026-11-28 21:57:25.240577','2026-11-28 21:57:27.305198',NULL),(39,'8f733ddd-2644-4ac6-8bc1-0d5da357145d','REFUND:17:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',61,'{\"recipientUserId\":36,\"eventId\":\"8f733ddd-2644-4ac6-8bc1-0d5da357145d\",\"occurredAt\":\"2026-11-28T21:57:31.202778200\",\"data\":{\"amount\":2000000.00,\"paymentId\":71,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-D43F-PSE0-BM3P\",\"bookingId\":61,\"refundId\":17,\"refundCode\":\"OCEAN-REF-7FBB4E4649\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":61}','SENT',0,'2026-11-28 21:57:31.202778','2026-11-28 21:57:31.202778','2026-11-28 21:57:32.412654',NULL),(40,'5dfe6eaa-1fb3-4121-9023-b973de961eca','PAYMENT:75:PAYMENT_PENDING',48,'PAYMENT_PENDING','BOOKING',65,'{\"recipientUserId\":48,\"eventId\":\"5dfe6eaa-1fb3-4121-9023-b973de961eca\",\"occurredAt\":\"2026-11-30T13:43:20.262085200\",\"data\":{\"expiredAt\":\"2026-11-30T13:58:20.211877500\",\"amount\":2000000.00,\"paymentId\":75,\"paymentMethod\":\"SEPAY\",\"bookingId\":65,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":65}','SENT',0,'2026-11-30 13:43:20.262085','2026-11-30 13:43:20.262085','2026-11-30 13:43:22.560643',NULL),(41,'ca4ce34e-7ff3-44ea-b482-f427a3ed3973','PAYMENT:75:PAYMENT_SUCCESS',48,'PAYMENT_SUCCESS','BOOKING',65,'{\"recipientUserId\":48,\"eventId\":\"ca4ce34e-7ff3-44ea-b482-f427a3ed3973\",\"occurredAt\":\"2026-11-30T13:43:44.894749900\",\"data\":{\"expiredAt\":\"2026-11-30T13:58:20.211878\",\"amount\":2000000.00,\"paymentId\":75,\"paymentMethod\":\"SEPAY\",\"bookingId\":65,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":65}','SENT',0,'2026-11-30 13:43:44.894750','2026-11-30 13:43:44.894750','2026-11-30 13:43:47.726442',NULL),(42,'e408056e-79e2-4e64-a182-3796ad07172d','WALLET:OCEAN-PO-59F8F70DA1:PAYOUT_RECEIVED',35,'WALLET_PAYOUT_RECEIVED','BOOKING',65,'{\"recipientUserId\":35,\"eventId\":\"e408056e-79e2-4e64-a182-3796ad07172d\",\"occurredAt\":\"2026-11-30T13:53:29.757480900\",\"data\":{\"amount\":\"1.800.000\",\"platformFee\":\"200.000\",\"bookingId\":65},\"referenceType\":\"BOOKING\",\"eventType\":\"WALLET_PAYOUT_RECEIVED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":65}','SENT',0,'2026-11-30 13:53:29.757481','2026-11-30 13:53:29.757481','2026-11-30 13:53:34.262860',NULL),(43,'2b488781-c8d6-4da3-a03d-24132dc259c6','PAYMENT:77:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',67,'{\"recipientUserId\":36,\"eventId\":\"2b488781-c8d6-4da3-a03d-24132dc259c6\",\"occurredAt\":\"2026-12-02T19:06:28.520805400\",\"data\":{\"expiredAt\":\"2026-12-02T19:21:28.268300\",\"amount\":180000.00,\"paymentId\":77,\"paymentMethod\":\"SEPAY\",\"bookingId\":67,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":67}','SENT',0,'2026-12-02 19:06:28.520805','2026-12-02 19:06:28.520805','2026-12-02 19:06:31.209666',NULL),(44,'8b999e4d-0196-4ea9-b486-f39779ed2867','PAYMENT:77:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',67,'{\"recipientUserId\":36,\"eventId\":\"8b999e4d-0196-4ea9-b486-f39779ed2867\",\"occurredAt\":\"2026-12-02T19:07:01.999069\",\"data\":{\"expiredAt\":\"2026-12-02T19:21:28.268300\",\"amount\":180000.00,\"paymentId\":77,\"paymentMethod\":\"SEPAY\",\"bookingId\":67,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":67}','SENT',0,'2026-12-02 19:07:01.999069','2026-12-02 19:07:01.999069','2026-12-02 19:07:06.477423',NULL),(45,'c6acb7de-03af-412c-af9a-de7508f471b1','WALLET:OCEAN-PO-41741B7553:PAYOUT_RECEIVED',51,'WALLET_PAYOUT_RECEIVED','BOOKING',67,'{\"recipientUserId\":51,\"eventId\":\"c6acb7de-03af-412c-af9a-de7508f471b1\",\"occurredAt\":\"2026-12-02T19:15:56.772282900\",\"data\":{\"amount\":\"162.000\",\"platformFee\":\"18.000\",\"bookingId\":67},\"referenceType\":\"BOOKING\",\"eventType\":\"WALLET_PAYOUT_RECEIVED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":67}','SENT',0,'2026-12-02 19:15:56.772283','2026-12-02 19:15:56.772283','2026-12-02 19:15:58.174832',NULL),(46,'c3f2da40-f1bc-4176-925f-3601924759c9','WALLET:OCEAN-PO-19E3B05D1E:FEE_DEDUCTED',35,'WALLET_PLATFORM_FEE_DEDUCTED','BOOKING',66,'{\"recipientUserId\":35,\"eventId\":\"c3f2da40-f1bc-4176-925f-3601924759c9\",\"occurredAt\":\"2026-12-04T17:09:01.326830500\",\"data\":{\"amount\":\"200.000\",\"bookingId\":66},\"referenceType\":\"BOOKING\",\"eventType\":\"WALLET_PLATFORM_FEE_DEDUCTED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":66}','SENT',5,'2026-12-04 17:16:20.013207','2026-12-04 17:09:01.326831','2026-12-04 17:16:21.489325',NULL),(47,'8ad5bb7a-ea17-464f-a328-92e819e379ac','WALLET:OCEAN-PO-7D99E3109C:FEE_DEDUCTED',35,'WALLET_PLATFORM_FEE_DEDUCTED','BOOKING',24,'{\"recipientUserId\":35,\"eventId\":\"8ad5bb7a-ea17-464f-a328-92e819e379ac\",\"occurredAt\":\"2026-12-04T17:19:45.176625200\",\"data\":{\"amount\":\"150.000\",\"bookingId\":24},\"referenceType\":\"BOOKING\",\"eventType\":\"WALLET_PLATFORM_FEE_DEDUCTED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":24}','SENT',0,'2026-12-04 17:19:45.176625','2026-12-04 17:19:45.176625','2026-12-04 17:19:47.147583',NULL),(48,'ce8d6926-934c-47b9-a9b1-1488628007b1','PAYMENT:78:PAYMENT_PENDING',36,'PAYMENT_PENDING','BOOKING',69,'{\"recipientUserId\":36,\"eventId\":\"ce8d6926-934c-47b9-a9b1-1488628007b1\",\"occurredAt\":\"2026-12-07T11:37:23.707998900\",\"data\":{\"expiredAt\":\"2026-12-07T11:52:23.494066200\",\"amount\":1500000.00,\"paymentId\":78,\"paymentMethod\":\"SEPAY\",\"bookingId\":69,\"paymentStatus\":\"PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":69}','SENT',0,'2026-12-07 11:37:23.707999','2026-12-07 11:37:23.707999','2026-12-07 11:37:29.260471',NULL),(49,'1ff65817-5bd0-4385-b332-d21eebc0dd3d','PAYMENT:78:PAYMENT_SUCCESS',36,'PAYMENT_SUCCESS','BOOKING',69,'{\"recipientUserId\":36,\"eventId\":\"1ff65817-5bd0-4385-b332-d21eebc0dd3d\",\"occurredAt\":\"2026-12-07T11:37:53.817414600\",\"data\":{\"expiredAt\":\"2026-12-07T11:52:23.494066\",\"amount\":1500000.00,\"paymentId\":78,\"paymentMethod\":\"SEPAY\",\"bookingId\":69,\"paymentStatus\":\"PAID\"},\"referenceType\":\"BOOKING\",\"eventType\":\"PAYMENT_SUCCESS\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":69}','SENT',0,'2026-12-07 11:37:53.817415','2026-12-07 11:37:53.817415','2026-12-07 11:37:54.481946',NULL),(50,'a4fb1c54-f637-42b6-9499-009a8589dee9','REFUND:18:REFUND_PENDING',36,'REFUND_PENDING','BOOKING',69,'{\"recipientUserId\":36,\"eventId\":\"a4fb1c54-f637-42b6-9499-009a8589dee9\",\"occurredAt\":\"2026-12-07T13:33:26.956712100\",\"data\":{\"amount\":1500000.00,\"paymentId\":78,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"PENDING\",\"bookingId\":69,\"refundId\":18,\"refundCode\":\"OCEAN-REF-61552F4DF6\",\"paymentStatus\":\"REFUND_PENDING\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_PENDING\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":69}','SENT',0,'2026-12-07 13:33:26.956712','2026-12-07 13:33:26.956712','2026-12-07 13:33:31.118346',NULL),(51,'6fe56a6f-c8cb-48f3-a1ae-6dc6f5241861','REFUND:18:REFUND_COMPLETED',36,'REFUND_COMPLETED','BOOKING',69,'{\"recipientUserId\":36,\"eventId\":\"6fe56a6f-c8cb-48f3-a1ae-6dc6f5241861\",\"occurredAt\":\"2026-12-07T13:33:31.013043300\",\"data\":{\"amount\":1500000.00,\"paymentId\":78,\"paymentMethod\":\"SEPAY\",\"refundStatus\":\"COMPLETED\",\"sepayRefundId\":\"RF-95QS-EFY7-DG96\",\"bookingId\":69,\"refundId\":18,\"refundCode\":\"OCEAN-REF-61552F4DF6\",\"paymentStatus\":\"REFUNDED\"},\"referenceType\":\"BOOKING\",\"eventType\":\"REFUND_COMPLETED\",\"sourceService\":\"PAYMENT_SERVICE\",\"referenceId\":69}','SENT',0,'2026-12-07 13:33:31.013043','2026-12-07 13:33:31.013043','2026-12-07 13:33:31.164951',NULL);
/*!40000 ALTER TABLE `payment_notification_outbox` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_refunds`
--

DROP TABLE IF EXISTS `payment_refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_refunds` (
  `refund_id` bigint NOT NULL AUTO_INCREMENT,
  `payment_id` bigint NOT NULL,
  `booking_id` bigint NOT NULL,
  `customer_id` bigint NOT NULL,
  `refund_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(38,2) NOT NULL,
  `currency` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `customer_bank_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_account_number` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `customer_account_name` varchar(150) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_transaction_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_reference_code` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `processed_at` datetime(6) DEFAULT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `failure_reason` varchar(500) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `idempotency_key` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sepay_refund_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sepay_refund_status` varchar(30) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sepay_transaction_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `auto_refund` bit(1) NOT NULL DEFAULT b'0',
  PRIMARY KEY (`refund_id`),
  UNIQUE KEY `uk_payment_refunds_refund_code` (`refund_code`),
  UNIQUE KEY `uk_payment_refunds_payment_id` (`payment_id`),
  UNIQUE KEY `UK5v5xlg5ra5iyjjmphdg02hun4` (`idempotency_key`),
  UNIQUE KEY `UK4v50whyvdb9kl3b53j63mulsd` (`sepay_refund_id`),
  KEY `idx_payment_refunds_payment_id` (`payment_id`),
  KEY `idx_payment_refunds_booking_id` (`booking_id`),
  KEY `idx_payment_refunds_customer_id` (`customer_id`),
  KEY `idx_payment_refunds_status` (`status`),
  KEY `idx_payment_refunds_refund_code` (`refund_code`),
  KEY `idx_payment_refunds_reference_code` (`bank_reference_code`)
) ENGINE=InnoDB AUTO_INCREMENT=19 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_refunds`
--

LOCK TABLES `payment_refunds` WRITE;
/*!40000 ALTER TABLE `payment_refunds` DISABLE KEYS */;
INSERT INTO `payment_refunds` VALUES (8,35,22,36,'OCEAN-REF-C9B4D27E3F',2000000.00,'VND','REVIEW_REQUIRED',NULL,NULL,NULL,NULL,NULL,'2026-10-28 21:41:19.085182',NULL,'SePay HTTP 422. Cần đối soát error_code.','2026-10-28 20:20:12.115302','2026-10-28 22:06:23.012706','OCEAN-REFUND-8-01',NULL,NULL,'a8f5a39f-d12a-11f1-8f53-a6006ab65aca',_binary ''),(9,34,21,36,'OCEAN-REF-1C2F8BC100',2000000.00,'VND','REVIEW_REQUIRED',NULL,NULL,NULL,NULL,NULL,'2026-10-28 21:41:21.847072',NULL,'SePay HTTP 422. Cần đối soát error_code.','2026-10-28 20:44:45.800413','2026-10-28 22:06:25.497809','OCEAN-REFUND-9-01',NULL,NULL,'430800e7-d11e-11f1-8f53-a6006ab65aca',_binary ''),(10,38,25,36,'OCEAN-REF-3A351259F2',1500000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-10-28 23:09:51.457055','2026-10-28 23:09:53.450732',NULL,'2026-10-28 23:06:49.506844','2026-10-28 23:09:53.437734','OCEAN-REFUND-10-01','RF-TZXN-GK5C-CB4A','succeeded','ab5c9b23-d2e8-11f1-8895-0afffe87053b',_binary ''),(11,39,26,36,'OCEAN-REF-3217EF936A',1500000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-10-29 18:05:58.606614','2026-10-29 18:06:00.534843',NULL,'2026-10-29 18:05:50.880729','2026-10-29 18:06:00.534843','OCEAN-REFUND-11-01','RF-ZN9N-48XZ-P525','succeeded','677d8260-d380-11f1-8895-0afffe87053b',_binary ''),(12,40,27,36,'OCEAN-REF-3D56EDAD0B',2000000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-10-30 21:55:32.667866','2026-10-30 21:55:34.748246',NULL,'2026-10-30 21:55:29.247573','2026-10-30 21:55:34.743923','OCEAN-REFUND-12-01','RF-9Z31-DWDJ-RFWH','succeeded','9bf7c677-d471-11f1-8895-0afffe87053b',_binary ''),(13,50,37,36,'OCEAN-REF-6649D48806',2000000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-11-04 11:42:33.229982','2026-11-04 11:42:35.333465',NULL,'2026-11-04 11:42:25.727617','2026-11-04 11:42:35.328937','OCEAN-REFUND-13-01','RF-1PH8-GTQ8-D409','succeeded','b1a92fe8-d809-11f1-8895-0afffe87053b',_binary ''),(14,63,50,36,'OCEAN-REF-18A5F60B80',1300000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-11-13 21:11:49.326669','2026-11-13 21:11:51.056570',NULL,'2026-11-13 21:11:40.569810','2026-11-13 21:11:51.051570','OCEAN-REFUND-14-01','RF-JWQ5-NNPV-8B7D','succeeded','e85d34ee-df68-11f1-8895-0afffe87053b',_binary ''),(15,64,51,36,'OCEAN-REF-A3AFA9C5C3',1300000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-11-13 22:07:07.193828','2026-11-13 22:07:08.998155',NULL,'2026-11-13 22:06:59.365443','2026-11-13 22:07:08.994071','OCEAN-REFUND-15-01','RF-QBFV-DG2V-NCDW','succeeded','b9324825-df73-11f1-8895-0afffe87053b',_binary ''),(16,65,53,36,'OCEAN-REF-74EB35BBCC',2000000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-11-16 13:55:33.982489','2026-11-16 13:55:36.093355',NULL,'2026-11-16 13:55:32.108440','2026-11-16 13:55:36.091012','OCEAN-REFUND-16-01','RF-XG6W-P4HD-BSEW','succeeded','ad1072a9-e18a-11f1-8895-0afffe87053b',_binary ''),(17,71,61,36,'OCEAN-REF-7FBB4E4649',2000000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-11-28 21:57:28.062317','2026-11-28 21:57:31.195270',NULL,'2026-11-28 21:57:25.218492','2026-11-28 21:57:31.193266','OCEAN-REFUND-17-01','RF-D43F-PSE0-BM3P','succeeded','ccc16148-eb37-11f1-8895-0afffe87053b',_binary ''),(18,78,69,36,'OCEAN-REF-61552F4DF6',1500000.00,'VND','COMPLETED',NULL,NULL,NULL,NULL,NULL,'2026-12-07 13:33:28.980613','2026-12-07 13:33:31.005094',NULL,'2026-12-07 13:33:26.916977','2026-12-07 13:33:31.003144','OCEAN-REFUND-18-01','RF-95QS-EFY7-DG96','succeeded','f758403d-f1f7-11f1-8895-0afffe87053b',_binary '');
/*!40000 ALTER TABLE `payment_refunds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_status_logs`
--

DROP TABLE IF EXISTS `payment_status_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_status_logs` (
  `payment_log_id` bigint NOT NULL AUTO_INCREMENT,
  `payment_id` bigint NOT NULL,
  `old_status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `changed_by` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `note` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`payment_log_id`),
  KEY `idx_payment_logs_payment_id` (`payment_id`),
  KEY `idx_payment_logs_changed_at` (`changed_at`),
  CONSTRAINT `fk_payment_logs_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=132 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_status_logs`
--

LOCK TABLES `payment_status_logs` WRITE;
/*!40000 ALTER TABLE `payment_status_logs` DISABLE KEYS */;
INSERT INTO `payment_status_logs` VALUES (58,29,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-25 18:24:13.444085'),(59,29,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-25 18:26:41.098259'),(60,30,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-25 18:29:22.080255'),(61,30,'PENDING','EXPIRED','SYSTEM','Thanh toán SePay hết hạn sau 15 phút. Booking sẽ được tự động hủy.','2026-10-25 18:31:10.449821'),(62,31,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-25 20:35:58.902116'),(63,31,'PENDING','EXPIRED','SYSTEM','Thanh toán SePay hết hạn sau 15 phút. Booking sẽ được tự động hủy.','2026-10-25 20:51:31.025442'),(64,32,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-25 21:52:43.407505'),(65,32,'PENDING','EXPIRED','SYSTEM','Thanh toán SePay hết hạn sau 15 phút. Booking sẽ được tự động hủy.','2026-10-25 22:08:40.775437'),(66,33,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-26 15:23:24.379446'),(67,33,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-26 15:29:10.855274'),(68,34,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-26 16:08:23.972790'),(69,34,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-26 16:18:54.675446'),(70,35,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-26 17:45:41.034262'),(71,35,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-26 17:47:39.529199'),(72,36,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-10-27 16:36:55.123920'),(73,37,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-10-27 16:37:46.174818'),(74,38,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-28 22:59:52.728678'),(75,38,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-28 23:00:18.628121'),(76,39,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-29 16:54:58.451049'),(77,39,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-29 17:06:28.650797'),(78,40,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-10-30 21:42:11.735882'),(79,40,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-10-30 21:53:04.899616'),(80,41,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 13:37:17.441955'),(81,42,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 13:54:40.745644'),(82,43,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 15:56:59.131069'),(83,44,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 21:46:54.661875'),(84,45,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 22:05:33.211512'),(85,46,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 22:35:49.586248'),(86,47,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 22:42:28.601977'),(87,48,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-03 22:44:22.301583'),(88,49,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-03 23:00:48.413144'),(89,49,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-03 23:01:09.157710'),(90,50,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-04 11:38:38.805184'),(91,50,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-04 11:39:19.341385'),(92,51,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 13:52:41.355980'),(93,52,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 13:55:34.585642'),(94,53,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 21:24:11.226768'),(95,54,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 21:27:08.873484'),(96,55,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 21:41:55.157216'),(97,56,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 21:57:36.574379'),(98,57,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 22:29:27.860415'),(99,58,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 22:37:48.489812'),(100,59,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-04 22:59:14.449597'),(101,60,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-13 18:31:10.495341'),(102,60,'PENDING','EXPIRED','SYSTEM','Thanh toán SePay hết hạn sau 15 phút. Booking sẽ được tự động hủy.','2026-11-13 18:46:53.433011'),(103,61,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-13 20:32:15.267239'),(104,62,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-13 20:34:10.678555'),(105,63,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-13 20:48:05.376521'),(106,63,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-13 20:48:30.256366'),(107,64,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-13 22:05:27.774140'),(108,64,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-13 22:05:55.435088'),(109,65,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-16 13:54:59.131749'),(110,65,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-16 13:55:16.334037'),(111,66,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-27 14:07:49.270853'),(112,66,'PENDING','PAID','SYSTEM','Ghi nhận thanh toán tiền mặt khi hoàn thành đơn dịch vụ.','2026-11-27 15:12:44.441766'),(113,67,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-28 12:04:13.723038'),(114,68,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-28 12:08:42.184604'),(115,69,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-28 14:19:07.228944'),(116,67,'PENDING','PAID','SYSTEM','Ghi nhận thanh toán tiền mặt khi hoàn thành đơn dịch vụ.','2026-11-28 21:14:13.981346'),(117,70,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-28 21:24:54.231902'),(118,71,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-28 21:25:39.754054'),(119,71,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-28 21:27:12.457192'),(120,72,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-28 21:28:32.634075'),(121,73,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-29 14:15:53.400777'),(122,74,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-11-30 13:32:18.265509'),(123,75,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-11-30 13:43:20.245081'),(124,75,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-11-30 13:43:44.886466'),(125,76,NULL,'PENDING','SYSTEM','Tạo thanh toán tiền mặt, chờ thu tiền','2026-12-01 12:50:53.233130'),(126,77,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-12-02 19:06:28.455243'),(127,77,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-12-02 19:07:01.986004'),(128,76,'PENDING','PAID','SYSTEM','Ghi nhận thanh toán tiền mặt khi hoàn thành đơn dịch vụ.','2026-12-04 17:08:04.972666'),(129,37,'PENDING','PAID','SYSTEM','Ghi nhận thanh toán tiền mặt khi hoàn thành đơn dịch vụ.','2026-12-04 17:19:43.059731'),(130,78,NULL,'PENDING','SYSTEM','Tạo thanh toán SePay Test Mode','2026-12-07 11:37:23.663546'),(131,78,'PENDING','PAID','SEPAY_TEST_WEBHOOK','Thanh toan gia lap thanh cong qua SePay Test Mode','2026-12-07 11:37:53.811480');
/*!40000 ALTER TABLE `payment_status_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_webhook_events`
--

DROP TABLE IF EXISTS `payment_webhook_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_webhook_events` (
  `webhook_event_id` bigint NOT NULL AUTO_INCREMENT,
  `payment_id` bigint DEFAULT NULL,
  `gateway_name` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'SEPAY',
  `gateway_event_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `bank_transaction_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transfer_content` varchar(255) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `transfer_amount` decimal(38,2) DEFAULT NULL,
  `payload` json NOT NULL,
  `processing_status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `error_message` text CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci,
  `received_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `processed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`webhook_event_id`),
  UNIQUE KEY `uk_webhook_gateway_event` (`gateway_name`,`gateway_event_id`),
  KEY `idx_webhook_payment_id` (`payment_id`),
  KEY `idx_webhook_bank_transaction` (`bank_transaction_id`),
  KEY `idx_webhook_processing_status` (`processing_status`),
  KEY `idx_webhook_received_at` (`received_at`),
  CONSTRAINT `fk_webhook_events_payment` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`payment_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_webhook_processing_status` CHECK ((`processing_status` in (_utf8mb4'RECEIVED',_utf8mb4'PROCESSED',_utf8mb4'IGNORED',_utf8mb4'FAILED',_utf8mb4'UNMATCHED',_utf8mb4'DUPLICATE')))
) ENGINE=InnoDB AUTO_INCREMENT=37 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_webhook_events`
--

LOCK TABLES `payment_webhook_events` WRITE;
/*!40000 ALTER TABLE `payment_webhook_events` DISABLE KEYS */;
INSERT INTO `payment_webhook_events` VALUES (17,29,'SEPAY','41483','41483','SEVQR OCEANF4DC415F',2000000.00,'{\"id\": 41483, \"code\": \"\", \"content\": \"SEVQR OCEANF4DC415F\", \"gateway\": \"MBBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANF4DC415F\", \"transferType\": \"in\", \"accountNumber\": \"0000000002\", \"referenceCode\": \"SB0FF2F1F1F085\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-10-25 18:26:39\"}','PROCESSED',NULL,'2026-10-25 18:26:41.020601','2026-10-25 18:26:41.092961'),(18,33,'SEPAY','41733','41733','SEVQR OCEANC4D48054',1500000.00,'{\"id\": 41733, \"code\": \"\", \"content\": \"SEVQR OCEANC4D48054\", \"gateway\": \"MBBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANC4D48054\", \"transferType\": \"in\", \"accountNumber\": \"0000000002\", \"referenceCode\": \"SB76F29545BF1F\", \"transferAmount\": 1500000, \"transactionDate\": \"2026-10-26 15:29:08\"}','PROCESSED',NULL,'2026-10-26 15:29:10.784416','2026-10-26 15:29:10.854336'),(19,34,'SEPAY','41746','41746','SEVQR OCEANEEE64B3E',2000000.00,'{\"id\": 41746, \"code\": \"OCEANEEE64B3E\", \"content\": \"SEVQR OCEANEEE64B3E\", \"gateway\": \"MBBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANEEE64B3E\", \"transferType\": \"in\", \"accountNumber\": \"0000000002\", \"referenceCode\": \"SB58B0B0F1C65E\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-10-26 16:18:52\"}','PROCESSED',NULL,'2026-10-26 16:18:54.606161','2026-10-26 16:18:54.666933'),(23,32,'SEPAY','952626462','952626462','SEVQR OCEAN411F9ACC',2000000.00,'{\"id\": 952626462, \"code\": \"OCEAN411F9ACC\", \"content\": \"SEVQR OCEAN411F9ACC\", \"gateway\": \"MBBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN411F9ACC\", \"transferType\": \"in\", \"accountNumber\": \"0000000002\", \"referenceCode\": \"TC10-952626462\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-10-26 17:37:19\"}','FAILED','Payment khong con PENDING. Trang thai: EXPIRED. Can doi soat neu da nhan tien.','2026-10-26 17:37:40.144029','2026-10-26 17:37:40.275581'),(24,35,'SEPAY','41767','41767','SEVQR OCEANC720AF30',2000000.00,'{\"id\": 41767, \"code\": \"OCEANC720AF30\", \"content\": \"SEVQR OCEANC720AF30\", \"gateway\": \"MBBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANC720AF30\", \"transferType\": \"in\", \"accountNumber\": \"0000000002\", \"referenceCode\": \"SB0A7B061FE2FA\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-10-26 17:47:37\"}','PROCESSED',NULL,'2026-10-26 17:47:39.506322','2026-10-26 17:47:39.527190'),(25,38,'SEPAY','42433','42433','SEVQR OCEAN4DCA6EF5',1500000.00,'{\"id\": 42433, \"code\": \"OCEAN4DCA6EF5\", \"content\": \"SEVQR OCEAN4DCA6EF5\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN4DCA6EF5\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB4AEAA4FE879E\", \"transferAmount\": 1500000, \"transactionDate\": \"2026-10-28 23:00:17\"}','PROCESSED',NULL,'2026-10-28 23:00:18.570406','2026-10-28 23:00:18.627111'),(26,39,'SEPAY','42688','42688','SEVQR OCEANB957D481',1500000.00,'{\"id\": 42688, \"code\": \"OCEANB957D481\", \"content\": \"SEVQR OCEANB957D481\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANB957D481\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB691E060B30DF\", \"transferAmount\": 1500000, \"transactionDate\": \"2026-10-29 17:06:27\"}','PROCESSED',NULL,'2026-10-29 17:06:28.547941','2026-10-29 17:06:28.642558'),(27,40,'SEPAY','42994','42994','SEVQR OCEANB759CC29',2000000.00,'{\"id\": 42994, \"code\": \"OCEANB759CC29\", \"content\": \"SEVQR OCEANB759CC29\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANB759CC29\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB246C59D7323A\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-10-30 21:53:03\"}','PROCESSED',NULL,'2026-10-30 21:53:04.781169','2026-10-30 21:53:04.885532'),(28,49,'SEPAY','44386','44386','SEVQR OCEAND08A74F2',2000000.00,'{\"id\": 44386, \"code\": \"OCEAND08A74F2\", \"content\": \"SEVQR OCEAND08A74F2\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAND08A74F2\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB0060B9CD6BCB\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-11-03 23:01:07\"}','PROCESSED',NULL,'2026-11-03 23:01:09.057380','2026-11-03 23:01:09.156616'),(29,50,'SEPAY','44614','44614','SEVQR OCEANB2F37D90',2000000.00,'{\"id\": 44614, \"code\": \"OCEANB2F37D90\", \"content\": \"SEVQR OCEANB2F37D90\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANB2F37D90\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB2AB6F5271395\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-11-04 11:39:17\"}','PROCESSED',NULL,'2026-11-04 11:39:19.267647','2026-11-04 11:39:19.340775'),(30,63,'SEPAY','49430','49430','SEVQR OCEANA686ED7A',1300000.00,'{\"id\": 49430, \"code\": \"OCEANA686ED7A\", \"content\": \"SEVQR OCEANA686ED7A\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANA686ED7A\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB7D98DE6E9B8A\", \"transferAmount\": 1300000, \"transactionDate\": \"2026-11-13 20:48:29\"}','PROCESSED',NULL,'2026-11-13 20:48:30.156487','2026-11-13 20:48:30.255361'),(31,64,'SEPAY','49460','49460','SEVQR OCEAN5A22D5A9',1300000.00,'{\"id\": 49460, \"code\": \"OCEAN5A22D5A9\", \"content\": \"SEVQR OCEAN5A22D5A9\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN5A22D5A9\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SBCBABC392FB11\", \"transferAmount\": 1300000, \"transactionDate\": \"2026-11-13 22:05:54\"}','PROCESSED',NULL,'2026-11-13 22:05:55.370514','2026-11-13 22:05:55.434084'),(32,65,'SEPAY','50270','50270','SEVQR OCEAN40091458',2000000.00,'{\"id\": 50270, \"code\": \"OCEAN40091458\", \"content\": \"SEVQR OCEAN40091458\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN40091458\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB4961BA191A5B\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-11-16 13:55:15\"}','PROCESSED',NULL,'2026-11-16 13:55:16.270114','2026-11-16 13:55:16.334038'),(33,71,'SEPAY','55516','55516','SEVQR OCEANE9C844ED',2000000.00,'{\"id\": 55516, \"code\": \"OCEANE9C844ED\", \"content\": \"SEVQR OCEANE9C844ED\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEANE9C844ED\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB61EEAB5989EB\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-11-28 21:27:11\"}','PROCESSED',NULL,'2026-11-28 21:27:12.374040','2026-11-28 21:27:12.455665'),(34,75,'SEPAY','55924','55924','SEVQR OCEAN94E121FE',2000000.00,'{\"id\": 55924, \"code\": \"OCEAN94E121FE\", \"content\": \"SEVQR OCEAN94E121FE\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN94E121FE\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB5B0CAD2C176F\", \"transferAmount\": 2000000, \"transactionDate\": \"2026-11-30 13:43:43\"}','PROCESSED',NULL,'2026-11-30 13:43:44.810293','2026-11-30 13:43:44.884458'),(35,77,'SEPAY','56869','56869','SEVQR OCEAN0701F25C',180000.00,'{\"id\": 56869, \"code\": \"OCEAN0701F25C\", \"content\": \"SEVQR OCEAN0701F25C\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN0701F25C\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB1CC148C52282\", \"transferAmount\": 180000, \"transactionDate\": \"2026-12-02 19:07:01\"}','PROCESSED',NULL,'2026-12-02 19:07:01.682287','2026-12-02 19:07:01.984001'),(36,78,'SEPAY','58606','58606','SEVQR OCEAN9379963C',1500000.00,'{\"id\": 58606, \"code\": \"OCEAN9379963C\", \"content\": \"SEVQR OCEAN9379963C\", \"gateway\": \"VietinBank\", \"subAccount\": \"\", \"accumulated\": 0, \"description\": \"SEVQR OCEAN9379963C\", \"transferType\": \"in\", \"accountNumber\": \"0000000003\", \"referenceCode\": \"SB84F0B850A69E\", \"transferAmount\": 1500000, \"transactionDate\": \"2026-12-07 11:37:53\"}','PROCESSED',NULL,'2026-12-07 11:37:53.760253','2026-12-07 11:37:53.811481');
/*!40000 ALTER TABLE `payment_webhook_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `payment_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `customer_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `payment_code` varchar(50) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(38,2) NOT NULL,
  `currency` varchar(10) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'VND',
  `payment_method` varchar(20) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(30) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci NOT NULL,
  `bank_transaction_id` varchar(100) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `paid_at` datetime(6) DEFAULT NULL,
  `expired_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `booking_sync_pending` bit(1) NOT NULL,
  `booking_synced_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`payment_id`),
  UNIQUE KEY `uk_payments_payment_code` (`payment_code`),
  UNIQUE KEY `uk_payments_booking_id` (`booking_id`),
  UNIQUE KEY `uk_payments_bank_transaction` (`bank_transaction_id`),
  KEY `idx_payments_booking_id` (`booking_id`),
  KEY `idx_payments_customer_id` (`customer_id`),
  KEY `idx_payments_provider_id` (`provider_id`),
  KEY `idx_payments_status` (`status`),
  KEY `idx_payments_expired_at` (`expired_at`),
  KEY `idx_payments_booking_sync` (`booking_sync_pending`,`status`),
  KEY `idx_payments_method_status_expired` (`payment_method`,`status`,`expired_at`),
  KEY `idx_payments_sync_method_status_id` (`booking_sync_pending`,`payment_method`,`status`,`payment_id`),
  KEY `idx_payments_bank_txn` (`bank_transaction_id`),
  CONSTRAINT `chk_payments_amount_positive` CHECK ((`amount` > 0)),
  CONSTRAINT `chk_payments_method` CHECK ((`payment_method` in (_utf8mb4'CASH',_utf8mb4'SEPAY'))),
  CONSTRAINT `chk_payments_status` CHECK ((`status` in (_utf8mb4'PENDING',_utf8mb4'PAID',_utf8mb4'FAILED',_utf8mb4'EXPIRED',_utf8mb4'CANCELLED',_utf8mb4'REFUND_PENDING',_utf8mb4'REFUNDED',_utf8mb4'REVIEW_REQUIRED')))
) ENGINE=InnoDB AUTO_INCREMENT=79 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (29,16,36,9,'OCEAN-F4DC415F',2000000.00,'VND','SEPAY','PAID','41483','2026-10-25 18:26:41.092961','2026-10-25 18:39:13.272362','2026-10-25 18:24:13.272362','2026-10-25 18:26:45.223683',_binary '\0','2026-10-25 18:26:45.174084'),(30,17,36,9,'OCEAN-E662DBAE',2000000.00,'VND','SEPAY','EXPIRED',NULL,NULL,'2026-10-25 18:29:12.000000','2026-10-25 18:29:22.070507','2026-10-25 22:34:38.394481',_binary '\0','2026-10-25 22:34:38.338458'),(31,18,36,9,'OCEAN-62F14731',2000000.00,'VND','SEPAY','EXPIRED',NULL,NULL,'2026-10-25 20:50:58.656419','2026-10-25 20:35:58.656419','2026-10-25 22:34:38.526952',_binary '\0','2026-10-25 22:34:38.522900'),(32,19,36,9,'OCEAN-411F9ACC',2000000.00,'VND','SEPAY','EXPIRED',NULL,NULL,'2026-10-25 22:07:43.199546','2026-10-25 21:52:43.199546','2026-10-25 22:34:38.595492',_binary '\0','2026-10-25 22:34:38.576552'),(33,20,36,9,'OCEAN-C4D48054',1500000.00,'VND','SEPAY','PAID','41733','2026-10-26 15:29:10.854336','2026-10-26 15:38:24.230778','2026-10-26 15:23:24.230778','2026-10-26 15:29:12.569488',_binary '\0','2026-10-26 15:29:12.558050'),(34,21,36,9,'OCEAN-EEE64B3E',2000000.00,'VND','SEPAY','REFUND_PENDING','41746','2026-10-26 16:18:54.666933','2026-10-26 16:23:23.946290','2026-10-26 16:08:23.946290','2026-10-28 20:44:45.800413',_binary '\0','2026-10-26 16:18:57.098843'),(35,22,36,9,'OCEAN-C720AF30',2000000.00,'VND','SEPAY','REFUND_PENDING','41767','2026-10-26 17:47:39.527190','2026-10-26 18:00:40.997387','2026-10-26 17:45:40.997387','2026-10-28 20:20:12.115302',_binary '\0','2026-10-26 17:49:20.631051'),(36,23,36,9,'OCEAN-B542C048',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-10-27 16:36:54.894879','2026-10-27 16:36:54.894879',_binary '\0',NULL),(37,24,36,9,'OCEAN-71BA9D0D',1500000.00,'VND','CASH','PAID',NULL,'2026-12-04 17:19:43.039291',NULL,'2026-10-27 16:37:46.159954','2026-12-04 17:19:43.039291',_binary '\0',NULL),(38,25,36,9,'OCEAN-4DCA6EF5',1500000.00,'VND','SEPAY','REFUNDED','42433','2026-10-28 23:00:18.627111','2026-10-28 23:14:52.608389','2026-10-28 22:59:52.608389','2026-10-28 23:09:53.450732',_binary '\0','2026-10-28 23:00:23.042594'),(39,26,36,9,'OCEAN-B957D481',1500000.00,'VND','SEPAY','REFUNDED','42688','2026-10-29 17:06:28.642558','2026-10-29 17:09:58.261095','2026-10-29 16:54:58.261095','2026-10-29 18:06:00.534843',_binary '\0','2026-10-29 17:06:32.524496'),(40,27,36,9,'OCEAN-B759CC29',2000000.00,'VND','SEPAY','REFUNDED','42994','2026-10-30 21:53:04.885532','2026-10-30 21:57:11.600160','2026-10-30 21:42:11.600160','2026-10-30 21:55:34.748246',_binary '\0','2026-10-30 21:53:08.877350'),(41,28,36,9,'OCEAN-41F290DA',2010000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 13:37:17.240789','2026-11-03 13:37:17.240789',_binary '\0',NULL),(42,29,36,9,'OCEAN-C968CC06',2035000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 13:54:40.722556','2026-11-03 13:54:40.722556',_binary '\0',NULL),(43,30,36,9,'OCEAN-E1BDC6C9',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 15:56:58.996514','2026-11-03 15:56:58.996514',_binary '\0',NULL),(44,31,36,9,'OCEAN-085A9721',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 21:46:54.507357','2026-11-03 21:46:54.507357',_binary '\0',NULL),(45,32,36,9,'OCEAN-AFF846E2',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 22:05:33.153620','2026-11-03 22:05:33.153620',_binary '\0',NULL),(46,33,36,9,'OCEAN-8DC32B06',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 22:35:49.560536','2026-11-03 22:35:49.560536',_binary '\0',NULL),(47,34,36,9,'OCEAN-B9A25EDC',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 22:42:28.577866','2026-11-03 22:42:28.577866',_binary '\0',NULL),(48,35,36,9,'OCEAN-0CC51079',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-03 22:44:22.293192','2026-11-03 22:44:22.293192',_binary '\0',NULL),(49,36,36,9,'OCEAN-D08A74F2',2000000.00,'VND','SEPAY','PAID','44386','2026-11-03 23:01:09.156616','2026-11-03 23:15:48.394386','2026-11-03 23:00:48.394386','2026-11-03 23:01:09.795738',_binary '\0','2026-11-03 23:01:09.773925'),(50,37,36,9,'OCEAN-B2F37D90',2000000.00,'VND','SEPAY','REFUNDED','44614','2026-11-04 11:39:19.340775','2026-11-04 11:53:38.737532','2026-11-04 11:38:38.737532','2026-11-04 11:42:35.333465',_binary '\0','2026-11-04 11:39:23.996734'),(51,38,36,8,'OCEAN-951356EC',150000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 13:52:40.961781','2026-11-04 13:52:40.961781',_binary '\0',NULL),(52,39,36,8,'OCEAN-38962120',200000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 13:55:34.575999','2026-11-04 13:55:34.575999',_binary '\0',NULL),(53,40,36,9,'OCEAN-108CE358',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 21:24:11.056584','2026-11-04 21:24:11.056584',_binary '\0',NULL),(54,41,36,9,'OCEAN-A318B642',1500000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 21:27:08.866646','2026-11-04 21:27:08.866646',_binary '\0',NULL),(55,42,36,9,'OCEAN-527E57F0',1500000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 21:41:55.125150','2026-11-04 21:41:55.125150',_binary '\0',NULL),(56,43,36,9,'OCEAN-EB4D79A4',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 21:57:36.554251','2026-11-04 21:57:36.554251',_binary '\0',NULL),(57,44,36,9,'OCEAN-86B0A806',1500000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 22:29:27.840769','2026-11-04 22:29:27.840769',_binary '\0',NULL),(58,45,36,9,'OCEAN-85B3B4B7',1500000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 22:37:48.476329','2026-11-04 22:37:48.476329',_binary '\0',NULL),(59,46,36,9,'OCEAN-D420CAF6',1500000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-04 22:59:14.429659','2026-11-04 22:59:14.429659',_binary '\0',NULL),(60,47,36,9,'OCEAN-60385EC2',1300000.00,'VND','SEPAY','EXPIRED',NULL,NULL,'2026-11-13 18:46:10.285057','2026-11-13 18:31:10.285057','2026-11-13 18:46:56.091872',_binary '\0','2026-11-13 18:46:56.072986'),(61,48,36,9,'OCEAN-B6C71C9E',1300000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-13 20:32:15.215413','2026-11-13 20:32:15.215413',_binary '\0',NULL),(62,49,36,9,'OCEAN-8C07D88E',1300000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-13 20:34:10.667724','2026-11-13 20:34:10.667724',_binary '\0',NULL),(63,50,36,9,'OCEAN-A686ED7A',1300000.00,'VND','SEPAY','REFUNDED','49430','2026-11-13 20:48:30.255361','2026-11-13 21:03:05.339120','2026-11-13 20:48:05.339120','2026-11-13 21:11:51.056570',_binary '\0','2026-11-13 20:48:32.772357'),(64,51,36,9,'OCEAN-5A22D5A9',1300000.00,'VND','SEPAY','REFUNDED','49460','2026-11-13 22:05:55.434084','2026-11-13 22:20:27.596246','2026-11-13 22:05:27.596246','2026-11-13 22:07:08.998155',_binary '\0','2026-11-13 22:06:00.637732'),(65,53,36,9,'OCEAN-40091458',2000000.00,'VND','SEPAY','REFUNDED','50270','2026-11-16 13:55:16.334038','2026-11-16 14:09:58.981966','2026-11-16 13:54:58.981966','2026-11-16 13:55:36.093355',_binary '\0','2026-11-16 13:55:19.758414'),(66,56,36,9,'OCEAN-2C83E6A6',2000000.00,'VND','CASH','PAID',NULL,'2026-11-27 15:12:44.368506',NULL,'2026-11-27 14:07:49.086613','2026-11-27 15:12:44.368506',_binary '\0',NULL),(67,57,36,9,'OCEAN-93C96D97',2000000.00,'VND','CASH','PAID',NULL,'2026-11-28 21:14:13.957112',NULL,'2026-11-28 12:04:13.509861','2026-11-28 21:14:13.957112',_binary '\0',NULL),(68,58,36,9,'OCEAN-D5B098D5',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-28 12:08:42.182689','2026-11-28 12:08:42.182689',_binary '\0',NULL),(69,59,36,9,'OCEAN-F591EB53',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-28 14:19:07.193078','2026-11-28 14:19:07.193078',_binary '\0',NULL),(70,60,36,9,'OCEAN-01066919',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-28 21:24:54.212561','2026-11-28 21:24:54.212561',_binary '\0',NULL),(71,61,36,9,'OCEAN-E9C844ED',2000000.00,'VND','SEPAY','REFUNDED','55516','2026-11-28 21:27:12.455665','2026-11-28 21:40:39.742519','2026-11-28 21:25:39.742519','2026-11-28 21:57:31.195270',_binary '\0','2026-11-28 21:27:17.232504'),(72,62,36,9,'OCEAN-EF32F482',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-28 21:28:32.628716','2026-11-28 21:28:32.628716',_binary '\0',NULL),(73,63,36,8,'OCEAN-CC93EFC6',150000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-29 14:15:53.222627','2026-11-29 14:15:53.222627',_binary '\0',NULL),(74,64,36,9,'OCEAN-2D970544',2000000.00,'VND','CASH','PENDING',NULL,NULL,NULL,'2026-11-30 13:32:18.062566','2026-11-30 13:32:18.062566',_binary '\0',NULL),(75,65,48,9,'OCEAN-94E121FE',2000000.00,'VND','SEPAY','PAID','55924','2026-11-30 13:43:44.884458','2026-11-30 13:58:20.211878','2026-11-30 13:43:20.211878','2026-11-30 13:43:47.601736',_binary '\0','2026-11-30 13:43:47.582029'),(76,66,36,9,'OCEAN-140507D3',2000000.00,'VND','CASH','PAID',NULL,'2026-12-04 17:08:04.928224',NULL,'2026-12-01 12:50:53.082429','2026-12-04 17:08:04.928224',_binary '\0',NULL),(77,67,36,14,'OCEAN-0701F25C',180000.00,'VND','SEPAY','PAID','56869','2026-12-02 19:07:01.984001','2026-12-02 19:21:28.268300','2026-12-02 19:06:28.268300','2026-12-02 19:07:06.174886',_binary '\0','2026-12-02 19:07:06.169652'),(78,69,36,9,'OCEAN-9379963C',1500000.00,'VND','SEPAY','REFUNDED','58606','2026-12-07 11:37:53.811481','2026-12-07 11:52:23.494066','2026-12-07 11:37:23.494066','2026-12-07 13:33:31.005094',_binary '\0','2026-12-07 11:37:58.406285');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `platform_settings`
--

DROP TABLE IF EXISTS `platform_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `platform_settings` (
  `setting_key` varchar(100) NOT NULL,
  `setting_value` varchar(255) NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  `updated_by` bigint DEFAULT NULL,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `platform_settings`
--

LOCK TABLES `platform_settings` WRITE;
/*!40000 ALTER TABLE `platform_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `platform_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `provider_payouts`
--

DROP TABLE IF EXISTS `provider_payouts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `provider_payouts` (
  `payout_id` bigint NOT NULL AUTO_INCREMENT,
  `booking_id` bigint NOT NULL,
  `completed_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL,
  `currency` varchar(10) NOT NULL,
  `failure_reason` varchar(500) DEFAULT NULL,
  `fee_rate` decimal(7,4) DEFAULT NULL,
  `gross_amount` decimal(38,2) NOT NULL,
  `net_amount` decimal(38,2) NOT NULL,
  `payment_id` bigint NOT NULL,
  `payment_method` varchar(20) DEFAULT NULL,
  `payout_code` varchar(50) NOT NULL,
  `platform_fee` decimal(38,2) NOT NULL,
  `provider_id` bigint NOT NULL,
  `status` enum('CANCELLED','COMPLETED','FAILED','PENDING','REVIEW_REQUIRED','WAITING_BANK_INFO') NOT NULL,
  `updated_at` datetime(6) NOT NULL,
  PRIMARY KEY (`payout_id`),
  UNIQUE KEY `uk_provider_payouts_booking_id` (`booking_id`),
  UNIQUE KEY `UKh3xnt58sl6l0ejytaq44mbkm1` (`payout_code`),
  KEY `idx_provider_payouts_provider_id` (`provider_id`),
  KEY `idx_provider_payouts_status` (`status`),
  KEY `idx_provider_payouts_payout_code` (`payout_code`),
  KEY `idx_pp_provider_status_created` (`provider_id`,`status`,`created_at`),
  KEY `idx_pp_status_completed` (`status`,`completed_at`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `provider_payouts`
--

LOCK TABLES `provider_payouts` WRITE;
/*!40000 ALTER TABLE `provider_payouts` DISABLE KEYS */;
INSERT INTO `provider_payouts` VALUES (1,65,'2026-11-30 13:53:29.656443','2026-11-30 13:53:29.656443','VND',NULL,0.1000,2000000.00,1800000.00,75,'SEPAY','OCEAN-PO-59F8F70DA1',200000.00,9,'COMPLETED','2026-11-30 13:53:29.656443'),(2,67,'2026-12-02 19:15:56.622571','2026-12-02 19:15:56.622571','VND',NULL,0.1000,180000.00,162000.00,77,'SEPAY','OCEAN-PO-41741B7553',18000.00,14,'COMPLETED','2026-12-02 19:15:56.622571'),(3,66,'2026-12-04 17:09:01.230113','2026-12-04 17:09:01.230113','VND',NULL,0.1000,2000000.00,1800000.00,76,'CASH','OCEAN-PO-19E3B05D1E',200000.00,9,'COMPLETED','2026-12-04 17:09:01.230113'),(4,24,'2026-12-04 17:19:45.076626','2026-12-04 17:19:45.076626','VND',NULL,0.1000,1500000.00,1350000.00,37,'CASH','OCEAN-PO-7D99E3109C',150000.00,9,'COMPLETED','2026-12-04 17:19:45.076626');
/*!40000 ALTER TABLE `provider_payouts` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-07 23:37:17
