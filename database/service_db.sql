-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: service_db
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
-- Table structure for table `favorite_logs`
--

DROP TABLE IF EXISTS `favorite_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorite_logs` (
  `favorite_log_id` bigint NOT NULL AUTO_INCREMENT,
  `action` enum('ADD','REMOVE') DEFAULT NULL,
  `action_time` datetime(6) DEFAULT NULL,
  `auth_id` bigint DEFAULT NULL,
  `provider_id` bigint DEFAULT NULL,
  `service_id` bigint DEFAULT NULL,
  `target_id` bigint DEFAULT NULL,
  `target_type` enum('PROVIDER','SERVICE') DEFAULT NULL,
  PRIMARY KEY (`favorite_log_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorite_logs`
--

LOCK TABLES `favorite_logs` WRITE;
/*!40000 ALTER TABLE `favorite_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorite_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `favorites`
--

DROP TABLE IF EXISTS `favorites`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `favorites` (
  `favorite_id` bigint NOT NULL AUTO_INCREMENT,
  `auth_id` bigint DEFAULT NULL,
  `created_at` datetime(6) DEFAULT NULL,
  `provider_id` bigint DEFAULT NULL,
  `service_id` bigint DEFAULT NULL,
  `target_id` bigint DEFAULT NULL,
  `target_type` enum('PROVIDER','SERVICE') DEFAULT NULL,
  `updated_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`favorite_id`),
  UNIQUE KEY `uk_favorite_auth_target_type` (`auth_id`,`target_id`,`target_type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `favorites`
--

LOCK TABLES `favorites` WRITE;
/*!40000 ALTER TABLE `favorites` DISABLE KEYS */;
/*!40000 ALTER TABLE `favorites` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_categories`
--

DROP TABLE IF EXISTS `service_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_categories` (
  `category_id` bigint NOT NULL AUTO_INCREMENT,
  `parent_id` bigint DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `description` text,
  `provider_id` bigint DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  KEY `fk_category_parent` (`parent_id`),
  CONSTRAINT `fk_category_parent` FOREIGN KEY (`parent_id`) REFERENCES `service_categories` (`category_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=24 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_categories`
--

LOCK TABLES `service_categories` WRITE;
/*!40000 ALTER TABLE `service_categories` DISABLE KEYS */;
INSERT INTO `service_categories` VALUES (1,NULL,'Chăm sóc thú cưng',1,'2026-07-24 09:27:17','Mang đến giải pháp chăm sóc thú cưng toàn diện, giúp chủ nuôi dễ dàng tìm kiếm những người chăm sóc đáng tin cậy cho các nhu cầu hằng ngày, đảm bảo thú cưng luôn được quan tâm và yêu thương.',NULL),(2,NULL,'Chăm sóc người cao tuổi',1,'2026-07-24 09:28:05','Kết nối khách hàng với các dịch vụ hỗ trợ và chăm sóc người cao tuổi chuyên nghiệp, góp phần nâng cao chất lượng cuộc sống và mang lại sự an tâm cho gia đình.',NULL),(3,NULL,'Làm đẹp',1,'2026-07-24 09:28:22','Cung cấp đa dạng các dịch vụ làm đẹp, đáp ứng nhu cầu chăm sóc ngoại hình và thư giãn của khách hàng với trải nghiệm tiện lợi, hiện đại và linh hoạt.',NULL),(4,NULL,'Sửa chữa xe',1,'2026-07-24 09:28:47','Hỗ trợ khách hàng tiếp cận nhanh chóng các dịch vụ sửa chữa, bảo dưỡng và khắc phục sự cố phương tiện, giúp việc di chuyển luôn an toàn và thuận tiện.',NULL),(5,NULL,'Sửa chữa thiết bị gia dụng',1,'2026-07-24 09:29:06','Mang đến giải pháp hỗ trợ sửa chữa và bảo trì các thiết bị gia dụng, giúp kéo dài tuổi thọ thiết bị và duy trì sự tiện nghi trong cuộc sống hằng ngày.',NULL),(6,NULL,'Nấu ăn',1,'2026-07-24 09:29:30','Kết nối khách hàng với các dịch vụ ẩm thực và chế biến món ăn đa dạng, đáp ứng nhu cầu từ bữa ăn gia đình đến các dịp đặc biệt một cách tiện lợi và chuyên nghiệp.',NULL),(7,NULL,'Chăm sóc y tế',1,'2026-07-24 09:29:51','Cung cấp các giải pháp hỗ trợ chăm sóc sức khỏe, giúp khách hàng dễ dàng tiếp cận các dịch vụ y tế và chăm sóc phù hợp với nhu cầu cá nhân và gia đình.',NULL),(8,NULL,'Dọn dẹp',1,'2026-07-24 09:30:12','Mang đến các dịch vụ vệ sinh và dọn dẹp linh hoạt, góp phần xây dựng không gian sống sạch sẽ, thoải mái và nâng cao chất lượng cuộc sống cho khách hàng.',NULL),(9,1,'Tắm và vệ sinh thú cưng',1,'2026-07-24 10:25:50','Dịch vụ hỗ trợ chăm sóc vệ sinh toàn diện cho thú cưng, giúp duy trì sự sạch sẽ, thoải mái và nâng cao chất lượng cuộc sống cho các vật nuôi trong gia đình.',1),(10,1,'Trông giữ thú cưng',1,'2026-07-24 10:26:20','Dịch vụ trông giữ an toàn và đáng tin cậy dành cho thú cưng trong thời gian chủ nhân đi công tác, du lịch hoặc có công việc đột xuất.',1),(11,1,'Dắt thú cưng đi dạo',1,'2026-07-24 10:26:50','Mang đến dịch vụ hỗ trợ vận động và giải trí cho thú cưng, giúp chúng duy trì thể trạng tốt, tăng cường sự năng động và cải thiện tinh thần.',1),(12,1,'Cắt tỉa lông thú cưng',1,'2026-07-24 10:28:26','Tạo kiểu, cắt gọn lông giúp thú cưng sạch sẽ, thoải mái và có ngoại hình đáng yêu hơn.',1),(13,1,'Nhuộm lông thú cưng',1,'2026-07-24 10:28:41','Tạo màu sắc nổi bật cho bộ lông bằng sản phẩm an toàn, phù hợp với thú cưng.',1),(14,3,'Makeup ',1,'2026-07-24 10:46:17','Trang điểm theo phong cách mong muốn, phù hợp đi tiệc, sự kiện, chụp ảnh hoặc sử dụng hằng ngày.',2),(15,3,'Làm tóc và tạo kiểu',1,'2026-07-24 10:46:34','Cắt, uốn, duỗi, nhuộm và tạo kiểu tóc phù hợp với khuôn mặt và phong cách cá nhân.',2),(16,3,'Nail nghệ thuật',1,'2026-07-24 10:47:04','Thiết kế mẫu móng độc đáo với họa tiết, đính đá, vẽ móng theo yêu cầu.',2),(17,3,'Chăm sóc da mặt',1,'2026-07-24 10:47:17','Làm sạch, dưỡng ẩm và chăm sóc da giúp cải thiện vẻ ngoài và sức khỏe làn da.',2),(18,3,'Chăm sóc móng cơ bản',1,'2026-07-24 10:47:47','Cắt da, vệ sinh móng, dưỡng móng giúp móng tay chân sạch đẹp và khỏe mạnh.',2),(19,2,'Chăm sóc sinh hoạt',1,'2026-07-24 13:09:09','Hỗ trợ người cao tuổi trong sinh hoạt hằng ngày như ăn uống, vệ sinh cá nhân, di chuyển và theo dõi tình trạng sức khỏe tại nhà.',3),(20,2,'Hỗ trợ vệ sinh cá nhân',1,'2026-07-24 13:09:34','Giúp người cao tuổi thực hiện các hoạt động thường ngày như tắm rửa, thay quần áo, vệ sinh cá nhân và sắp xếp sinh hoạt.',3),(21,2,'Phục hồi chức năng ',1,'2026-07-24 13:10:52','Hỗ trợ tập luyện vận động, tập đi lại và các bài tập phục hồi giúp cải thiện khả năng vận động.',3),(22,8,'Dọn dẹp nhà cửa',1,'2026-07-24 13:26:16','Làm sạch toàn bộ căn hộ, tập trung vào các khu vực khó vệ sinh như góc tường, cửa kính và nội thất.',4),(23,8,'Vệ sinh thảm, nệm, sofa',1,'2026-07-24 13:27:05','',4);
/*!40000 ALTER TABLE `service_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_images`
--

DROP TABLE IF EXISTS `service_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_images` (
  `image_id` bigint NOT NULL AUTO_INCREMENT,
  `service_id` bigint NOT NULL,
  `image_url` varchar(500) NOT NULL,
  `caption` varchar(255) DEFAULT NULL,
  `sort_order` int DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`image_id`),
  KEY `fk_service_image` (`service_id`),
  CONSTRAINT `fk_service_image` FOREIGN KEY (`service_id`) REFERENCES `services` (`service_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_images`
--

LOCK TABLES `service_images` WRITE;
/*!40000 ALTER TABLE `service_images` DISABLE KEYS */;
INSERT INTO `service_images` VALUES (1,1,'/uploads/services/2_9_1_1.jfif',NULL,1,'2026-07-24 10:32:51'),(2,1,'/uploads/services/2_9_1_2.jfif',NULL,2,'2026-07-24 10:32:51'),(3,1,'/uploads/services/2_9_1_3.jfif',NULL,3,'2026-07-24 10:32:51'),(4,3,'/uploads/services/3_14_3_1.jfif',NULL,1,'2026-07-24 10:50:30'),(5,3,'/uploads/services/3_14_3_2.jfif',NULL,2,'2026-07-24 10:50:30'),(6,3,'/uploads/services/3_14_3_3.jfif',NULL,3,'2026-07-24 10:50:30'),(7,11,'/uploads/services/3_16_11_1.webp',NULL,1,'2026-07-27 16:27:44'),(8,11,'/uploads/services/3_16_11_2.jpg',NULL,2,'2026-07-27 16:27:44');
/*!40000 ALTER TABLE `service_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_package_images`
--

DROP TABLE IF EXISTS `service_package_images`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_package_images` (
  `package_image_id` bigint NOT NULL AUTO_INCREMENT,
  `package_id` bigint NOT NULL,
  `image_url` varchar(255) DEFAULT NULL,
  `caption` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`package_image_id`),
  KEY `fk_image_package` (`package_id`),
  CONSTRAINT `fk_image_package` FOREIGN KEY (`package_id`) REFERENCES `service_packages` (`package_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_package_images`
--

LOCK TABLES `service_package_images` WRITE;
/*!40000 ALTER TABLE `service_package_images` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_package_images` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_packages`
--

DROP TABLE IF EXISTS `service_packages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_packages` (
  `package_id` bigint NOT NULL AUTO_INCREMENT,
  `service_id` bigint NOT NULL,
  `provider_id` bigint NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `base_price` decimal(38,2) DEFAULT NULL,
  `duration_minutes` int NOT NULL,
  `unit` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `booking_count` bigint NOT NULL,
  `rating_1_count` bigint NOT NULL,
  `rating_2_count` bigint NOT NULL,
  `rating_3_count` bigint NOT NULL,
  `rating_4_count` bigint NOT NULL,
  `rating_5_count` bigint NOT NULL,
  `rating_avg` decimal(3,2) NOT NULL,
  `rating_count` bigint NOT NULL,
  `rating_sum` bigint NOT NULL,
  PRIMARY KEY (`package_id`),
  KEY `fk_package_service` (`service_id`),
  CONSTRAINT `fk_package_service` FOREIGN KEY (`service_id`) REFERENCES `services` (`service_id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_packages`
--

LOCK TABLES `service_packages` WRITE;
/*!40000 ALTER TABLE `service_packages` DISABLE KEYS */;
INSERT INTO `service_packages` VALUES (1,3,2,'Gói cơ bản ','Trang điểm phong cách châu Âu cơ bản tại nhà, bao gồm làm sạch da, dưỡng da nhẹ, lớp nền, trang điểm mắt, môi và tạo khối cơ bản. ',100000.00,60,'gói',1,'2026-07-24 14:06:28','2026-07-24 14:06:28',0,0,0,0,0,0,0.00,0,0),(2,3,2,'Nâng cao','Trang điểm chuyên sâu với mỹ phẩm cao cấp, tạo kiểu tóc, gắn mi giả, chỉnh sửa theo yêu cầu và hỗ trợ dặm lại lớp trang điểm khoảng 2 giờ.',300000.00,120,'gói',1,'2026-07-24 14:07:16','2026-07-24 14:07:16',0,0,0,0,0,0,0.00,0,0),(3,5,3,'Hỗ trợ vệ sinh cá nhân cơ bản','Hỗ trợ người cao tuổi thực hiện các hoạt động vệ sinh cá nhân như rửa mặt, thay quần áo và đảm bảo sự thoải mái trong sinh hoạt hằng ngày.',50000.00,60,'giờ',1,'2026-07-24 14:14:52','2026-07-25 10:19:29',1,0,0,0,0,1,5.00,1,5),(4,6,3,'Gói cơ bản dịch vụ','Hỗ trợ ăn uống dọn dẹp vệ sinh ',40000.00,57,'giờ',1,'2026-07-24 14:16:42','2026-07-24 14:16:42',0,0,0,0,0,0,0.00,0,0),(5,4,3,'Phục hồi chức năng cơ bản','- Đánh giá tình trạng vận động.\n- Hướng dẫn bài tập phục hồi cơ bản.\n- Hỗ trợ tập đi và vận động nhẹ.\n- Theo dõi tiến độ hồi phục.',100000.00,60,'buổi ',1,'2026-07-24 14:21:30','2026-07-24 14:21:30',0,0,0,0,0,0,0.00,0,0),(6,1,1,'Cơ bản','Tắm bằng sữa tắm chuyên dụng, sấy khô và chải lông, vệ sinh tai và bàn chân, xịt dưỡng và tạo mùi thơm nhẹ.',10000.00,60,'gói',1,'2026-07-24 14:26:03','2026-07-24 14:26:03',0,0,0,0,0,0,0.00,0,0),(7,2,1,'Cơ bản',' Làm sạch bằng sản phẩm tắm khô chuyên dụng, lau khô và chải lông, vệ sinh tai và bàn chân, xịt dưỡng tạo hương thơm nhẹ.',100000.00,45,'gói',1,'2026-07-24 15:08:08','2026-07-24 15:08:08',0,0,0,0,0,0,0.00,0,0),(8,2,1,'Nâng cao','Bao gồm oàn bộ gói Cơ bản, massage thư giãn, dưỡng lông chuyên sâu, gỡ rối lông nhẹ.',120000.00,60,'gói',1,'2026-07-24 15:09:43','2026-07-24 15:09:43',0,0,0,0,0,0,0.00,0,0),(9,7,4,'Cơ bản','Quét và lau sàn nhàm lau bụi bàn ghế và kệ tủ, vệ sinh nhà bếp cơ bản, vệ sinh phòng tắm, thu gom và đổ rác, sắp xếp gọn gàng khu vực sinh hoạt.',2000.00,120,'giờ',1,'2026-07-24 15:19:14','2026-07-26 18:10:33',0,0,0,0,0,0,0.00,0,0),(10,8,4,'Cơ bản ',' Vệ sinh tối đa 2 phòng ngủ, quét và lau sàn toàn bộ nhà, lau bụi nội thất cơ bản, vệ sinh nhà bếp và phòng tắm. thu gom và đổ rác, sắp xếp gọn gàng khu vực sinh hoạt.',400000.00,240,'lần',1,'2026-07-24 16:26:55','2026-07-24 16:57:33',1,0,0,0,0,1,5.00,1,5),(11,11,2,'Cơ bản','',10000.00,60,'gói',1,'2026-07-27 16:32:06','2026-07-27 16:32:06',0,0,0,0,0,0,0.00,0,0);
/*!40000 ALTER TABLE `service_packages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_packages_discounts`
--

DROP TABLE IF EXISTS `service_packages_discounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_packages_discounts` (
  `package_discount_id` bigint NOT NULL AUTO_INCREMENT,
  `package_id` bigint DEFAULT NULL,
  `discount_type` enum('FIXED','PERCENT') NOT NULL,
  `value` decimal(15,2) NOT NULL,
  `start_at` timestamp NULL DEFAULT NULL,
  `end_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `scope` enum('PACKAGE','SERVICE') NOT NULL,
  `service_id` bigint DEFAULT NULL,
  PRIMARY KEY (`package_discount_id`),
  KEY `idx_package_discount_package` (`package_id`),
  KEY `idx_package_discount_service` (`service_id`),
  KEY `idx_package_discount_active_time` (`is_active`,`start_at`,`end_at`),
  CONSTRAINT `fk_discount_package` FOREIGN KEY (`package_id`) REFERENCES `service_packages` (`package_id`) ON DELETE CASCADE,
  CONSTRAINT `FKdum7h4vx3pmjdc2go1ge30h7w` FOREIGN KEY (`service_id`) REFERENCES `services` (`service_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_packages_discounts`
--

LOCK TABLES `service_packages_discounts` WRITE;
/*!40000 ALTER TABLE `service_packages_discounts` DISABLE KEYS */;
INSERT INTO `service_packages_discounts` VALUES (2,NULL,'FIXED',10000.00,'2026-07-25 07:24:00','2026-07-31 10:23:00',1,'2026-07-25 10:23:44','SERVICE',3);
/*!40000 ALTER TABLE `service_packages_discounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `services`
--

DROP TABLE IF EXISTS `services`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `services` (
  `service_id` bigint NOT NULL AUTO_INCREMENT,
  `category_id` bigint NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text,
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `short_description` longtext,
  `steps` longtext,
  `notes` longtext,
  `policy` longtext,
  `condition` longtext,
  `image_url` varchar(255) DEFAULT NULL,
  `booking_count` bigint NOT NULL,
  `rating_1_count` bigint NOT NULL,
  `rating_2_count` bigint NOT NULL,
  `rating_3_count` bigint NOT NULL,
  `rating_4_count` bigint NOT NULL,
  `rating_5_count` bigint NOT NULL,
  `rating_avg` decimal(3,2) NOT NULL,
  `rating_count` bigint NOT NULL,
  `rating_sum` bigint NOT NULL,
  PRIMARY KEY (`service_id`),
  KEY `fk_service_category` (`category_id`),
  CONSTRAINT `fk_service_category` FOREIGN KEY (`category_id`) REFERENCES `service_categories` (`category_id`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES (1,9,'Tắm cho  cún lông dài','Dịch vụ tắm thú cưng lông dài được thiết kế dành riêng cho các giống chó, mèo có bộ lông dài như Poodle, Golden Retriever, Persian, Maine Coon,... Quy trình chăm sóc bao gồm tắm, sấy, chải lông và vệ sinh cơ bản nhằm hạn chế rối lông, giảm mùi hôi và giữ cho thú cưng luôn sạch sẽ, khỏe mạnh.',1,'2026-07-24 10:32:51','2026-07-24 14:25:04','Dịch vụ tắm và chăm sóc cơ bản dành cho thú cưng lông dài, giúp làm sạch lông, loại bỏ bụi bẩn và mang lại bộ lông mềm mượt, thơm tho.','Bước 1: Tiếp nhận thú cưng và kiểm tra tình trạng sức khỏe tổng quát.\nBước 2: Kiểm tra bộ lông, mức độ rối và các vấn đề về da (nếu có).\nBước 3: Tiến hành tắm bằng sản phẩm chuyên dụng phù hợp với từng loại lông.\nBước 4: Làm sạch tai, mắt và vệ sinh bàn chân.\nBước 5: Sấy khô và chải lông để loại bỏ lông rụng và hạn chế rối.\nBước 6: Cắt tỉa gọn gàng khu vực bàn chân và vệ sinh hậu môn (nếu cần).\nBước 7: Kiểm tra lần cuối và bàn giao thú cưng cho khách hàng.','• Hạn chế cho thú cưng tiếp xúc với nước trong vòng 24 giờ sau khi sử dụng dịch vụ.\n• Chải lông hằng ngày để tránh tình trạng rối lông.\n• Theo dõi các biểu hiện bất thường về da và liên hệ nếu cần được tư vấn.\n• Nên sử dụng dịch vụ định kỳ từ 2–4 tuần/lần để duy trì bộ lông khỏe đẹp.','• Cam kết sử dụng sản phẩm chăm sóc thú cưng an toàn và phù hợp.\n• Hỗ trợ tư vấn miễn phí về chăm sóc lông sau khi sử dụng dịch vụ.\n• Tiếp nhận phản hồi của khách hàng trong vòng 24 giờ.\n• Hoàn tiền hoặc hỗ trợ xử lý nếu xảy ra sự cố do lỗi từ phía nhà cung cấp dịch vụ.','• Áp dụng cho chó và mèo có bộ lông dài.\n• Thú cưng cần được tiêm phòng đầy đủ và không mắc các bệnh truyền nhiễm.\n• Có thể phát sinh phụ phí đối với thú cưng có kích thước lớn hoặc lông quá rối.\n• Khách hàng cần đặt lịch trước để đảm bảo thời gian phục vụ.','/uploads/services/2_9_1.jfif',0,0,0,0,0,0,0.00,0,0),(2,9,'Tắm khô cho thú cưng','Dịch vụ tắm khô sử dụng các sản phẩm chuyên dụng an toàn cho thú cưng để loại bỏ bụi bẩn, mùi hôi và dầu thừa trên lông mà không cần tắm bằng nước. Đây là giải pháp lý tưởng cho những thú cưng nhạy cảm, thú cưng cao tuổi, sau phẫu thuật hoặc không thích tiếp xúc với nước. Sau khi hoàn thành, thú cưng sẽ có bộ lông sạch sẽ, mềm mượt và thơm mát.',1,'2026-07-24 10:33:29','2026-07-24 14:43:29','Dịch vụ tắm khô cho thú cưng giúp làm sạch nhanh chóng mà không cần sử dụng nước, phù hợp với thú cưng sợ nước, đang bị bệnh nhẹ hoặc trong điều kiện thời tiết lạnh.','Bước 1: Tiếp nhận và kiểm tra tình trạng sức khỏe của thú cưng.\nBước 2: Đánh giá loại lông và mức độ vệ sinh cần thực hiện.\nBước 3: Sử dụng sản phẩm tắm khô chuyên dụng phù hợp với thú cưng.\nBước 4: Massage nhẹ nhàng để làm sạch bụi bẩn và dầu thừa trên lông.\nBước 5: Lau sạch bằng khăn mềm và chải lông.\nBước 6: Vệ sinh tai, mắt và bàn chân cơ bản.\nBước 7: Kiểm tra tổng thể và bàn giao thú cưng cho khách hàng.','• Không cần tắm lại bằng nước sau khi sử dụng dịch vụ.\n• Chải lông định kỳ để duy trì độ mềm mượt của bộ lông.\n• Theo dõi các dấu hiệu kích ứng da (nếu có) và liên hệ để được hỗ trợ.\n• Nên sử dụng dịch vụ 1–2 tuần/lần đối với thú cưng ít vận động hoặc sống trong môi trường máy lạnh.','• Cam kết sử dụng sản phẩm tắm khô an toàn và có nguồn gốc rõ ràng.\n• Hỗ trợ tư vấn chăm sóc lông miễn phí sau khi sử dụng dịch vụ.\n• Tiếp nhận và xử lý phản hồi của khách hàng trong vòng 24 giờ.\n• Hỗ trợ đổi lịch hoặc hoàn tiền theo chính sách nếu dịch vụ không được cung cấp đúng cam kết.','• Áp dụng cho chó và mèo từ 3 tháng tuổi trở lên.\n• Không áp dụng cho thú cưng mắc bệnh ngoài da nghiêm trọng hoặc có vết thương hở.\n• Khách hàng cần thông báo trước nếu thú cưng có tiền sử dị ứng.\n• Có thể phát sinh phụ phí đối với thú cưng có kích thước lớn hoặc cần chăm sóc đặc biệt.','/uploads/services/2_9_2.jfif',0,0,0,0,0,0,0.00,0,0),(3,14,'Make up phong cách châu âu tại nhà','Mang đến trải nghiệm trang điểm chuyên nghiệp ngay tại nhà với phong cách châu Âu hiện đại. Chuyên viên sẽ tư vấn kiểu makeup phù hợp với khuôn mặt, màu da và trang phục của khách hàng. Sử dụng mỹ phẩm chất lượng cao, đảm bảo lớp trang điểm bền đẹp, tự nhiên và lâu trôi trong suốt sự kiện.',1,'2026-07-24 10:50:30','2026-07-24 14:05:04','Dịch vụ trang điểm phong cách châu Âu tại nhà với lớp nền sắc nét, tông màu sang trọng và kỹ thuật tạo khối hiện đại, phù hợp cho tiệc, sự kiện và chụp ảnh.','Bước 1: Tiếp nhận thông tin và xác nhận lịch hẹn với khách hàng.\nBước 2: Tư vấn phong cách trang điểm phù hợp với khuôn mặt và nhu cầu sử dụng.\nBước 3: Kiểm tra tình trạng da và thực hiện các bước dưỡng da cơ bản trước khi trang điểm.\nBước 4: Tiến hành tạo lớp nền, che khuyết điểm và tạo khối theo phong cách châu Âu.\nBước 5: Trang điểm mắt, chân mày và môi với tông màu phù hợp.\nBước 6: Hoàn thiện kiểu tóc đơn giản (nếu có trong gói dịch vụ).\nBước 7: Kiểm tra tổng thể, chỉnh sửa chi tiết và bàn giao dịch vụ.\nBước 8: Hướng dẫn khách hàng cách giữ lớp trang điểm lâu trôi sau khi hoàn thành.','• Hạn chế chạm tay lên mặt để tránh làm ảnh hưởng đến lớp trang điểm.\n• Tránh tiếp xúc với nước hoặc môi trường có độ ẩm cao trong thời gian đầu.\n• Sử dụng sản phẩm tẩy trang phù hợp để làm sạch da sau khi kết thúc sự kiện.\n• Nếu có dấu hiệu kích ứng, hãy liên hệ với chuyên viên để được tư vấn.','• Hỗ trợ chỉnh sửa miễn phí trong vòng 60 phút sau khi hoàn thành dịch vụ nếu lớp trang điểm bị lỗi do kỹ thuật.\n• Không áp dụng bảo hành đối với các trường hợp lớp trang điểm bị ảnh hưởng bởi thời tiết, nước hoặc tác động từ phía khách hàng.\n• Mọi yêu cầu hỗ trợ cần được thông báo ngay trong ngày sử dụng dịch vụ.','• Áp dụng cho khách hàng đặt lịch trước tối thiểu 2 giờ.\n• Phạm vi phục vụ trong khu vực được hỗ trợ bởi nhà cung cấp dịch vụ.\n• Khách hàng cần chuẩn bị không gian đủ ánh sáng để chuyên viên thực hiện.\n• Có thể phát sinh phụ phí đối với các địa điểm ngoài phạm vi phục vụ hoặc các yêu cầu đặc biệt.','/uploads/services/3_14_3.jfif',0,0,0,0,0,0,0.00,0,0),(4,21,'Phục hồi chức năng sau phẫu thuật','Dịch vụ phục hồi chức năng sau phẫu thuật được thực hiện bởi đội ngũ nhân viên có chuyên môn, hỗ trợ khách hàng thực hiện các bài tập vận động phù hợp theo từng tình trạng sức khỏe. Chúng tôi giúp người sử dụng cải thiện khả năng đi lại, tăng cường sức mạnh cơ bắp, hạn chế biến chứng sau phẫu thuật và từng bước quay trở lại sinh hoạt bình thường trong môi trường quen thuộc tại nhà.',1,'2026-07-24 13:14:12','2026-07-24 14:20:38','Dịch vụ hỗ trợ phục hồi chức năng tại nhà dành cho người cao tuổi và bệnh nhân sau phẫu thuật, giúp cải thiện khả năng vận động, tăng cường sức khỏe và rút ngắn thời gian hồi phục.','Bước 1: Tiếp nhận yêu cầu và xác nhận lịch phục hồi chức năng.\nBước 2: Đánh giá tình trạng sức khỏe và khả năng vận động của khách hàng.\nBước 3: Xây dựng kế hoạch tập luyện phù hợp với tình trạng sau phẫu thuật.\nBước 4: Hướng dẫn các bài tập khởi động và phục hồi cơ bản.\nBước 5: Hỗ trợ thực hiện các bài tập vận động, đi lại và tăng cường cơ bắp.\nBước 6: Theo dõi tiến độ hồi phục và điều chỉnh bài tập khi cần thiết.\nBước 7: Ghi nhận kết quả và báo cáo tình trạng cho khách hàng hoặc người thân.','• Tuân thủ hướng dẫn của nhân viên phục hồi chức năng.\n• Không tự ý thực hiện các bài tập vượt quá khả năng của cơ thể.\n• Duy trì chế độ dinh dưỡng và nghỉ ngơi hợp lý.\n• Liên hệ với bác sĩ nếu xuất hiện các dấu hiệu bất thường như đau kéo dài hoặc khó thở.','• Cam kết thực hiện đúng lộ trình phục hồi đã thống nhất.\n• Hỗ trợ tư vấn miễn phí trong quá trình sử dụng dịch vụ.\n• Tiếp nhận và xử lý phản hồi của khách hàng trong vòng 24 giờ.\n• Hoàn tiền theo chính sách nếu dịch vụ không được cung cấp do lỗi từ phía nhà cung cấp.','• Áp dụng cho khách hàng đã được bác sĩ cho phép thực hiện phục hồi chức năng.\n• Khách hàng cần cung cấp thông tin về tình trạng phẫu thuật và hồ sơ liên quan (nếu có).\n• Dịch vụ áp dụng trong phạm vi khu vực được hỗ trợ.\n• Không áp dụng cho các trường hợp cần can thiệp y tế khẩn cấp hoặc điều trị nội trú.','/uploads/services/4_21_4.jpg',0,0,0,0,0,0,0.00,0,0),(5,20,'Hỗ trợ vệ sinh cá nhân','Dịch vụ hỗ trợ vệ sinh cá nhân được thiết kế dành cho người cao tuổi gặp khó khăn trong việc tự chăm sóc bản thân. Đội ngũ nhân viên sẽ hỗ trợ tận tình trong các hoạt động vệ sinh hằng ngày, đảm bảo sự sạch sẽ, thoải mái và an toàn, đồng thời giúp người thân an tâm hơn khi không thể thường xuyên ở bên cạnh.',1,'2026-07-24 13:15:08','2026-07-25 10:19:29','Dịch vụ hỗ trợ người cao tuổi thực hiện các hoạt động vệ sinh cá nhân hằng ngày như tắm rửa, thay quần áo, vệ sinh tay chân và chăm sóc cơ bản tại nhà.','Bước 1: Tiếp nhận yêu cầu và xác nhận lịch hẹn.\nBước 2: Tìm hiểu tình trạng sức khỏe và khả năng vận động của người cao tuổi.\nBước 3: Chuẩn bị các vật dụng cần thiết cho việc vệ sinh cá nhân.\nBước 4: Hỗ trợ tắm rửa, rửa mặt và vệ sinh tay chân.\nBước 5: Hỗ trợ thay quần áo và sắp xếp lại khu vực sinh hoạt.\nBước 6: Hỗ trợ di chuyển và đảm bảo an toàn trong quá trình thực hiện.\nBước 7: Báo cáo tình trạng và bàn giao cho người thân sau khi hoàn thành.','• Gia đình nên chuẩn bị sẵn khăn, quần áo và các vật dụng cá nhân.\n• Cung cấp thông tin về các vấn đề sức khỏe đặc biệt (nếu có).\n• Đảm bảo khu vực vệ sinh khô ráo, an toàn và đủ ánh sáng.\n• Thông báo trước nếu người cao tuổi có yêu cầu chăm sóc đặc biệt.','• Cam kết thực hiện đầy đủ các nội dung đã đăng ký.\n• Hỗ trợ tiếp nhận và xử lý phản hồi của khách hàng trong vòng 24 giờ.\n• Có thể đổi nhân viên chăm sóc nếu phát sinh vấn đề về thái độ hoặc chất lượng phục vụ.\n• Hoàn tiền theo chính sách nếu dịch vụ không được cung cấp do lỗi từ phía nhà cung cấp.','• Áp dụng cho người cao tuổi cần hỗ trợ vệ sinh cá nhân tại nhà.\n• Khách hàng cần đặt lịch trước tối thiểu 2 giờ.\n• Dịch vụ được cung cấp trong phạm vi khu vực hỗ trợ.\n• Không áp dụng cho các trường hợp cần can thiệp y tế chuyên sâu.','/uploads/services/4_20_5.jpg',1,0,0,0,0,1,5.00,1,5),(6,19,'Chăm sóc sinh hoạt cơ bản theo giờ','Dịch vụ chăm sóc sinh hoạt người cao tuổi được cung cấp bởi đội ngũ nhân viên tận tâm và được đào tạo bài bản. Chúng tôi hỗ trợ người cao tuổi trong các hoạt động thường nhật nhằm nâng cao chất lượng cuộc sống, giảm gánh nặng cho gia đình và đảm bảo người thân luôn được chăm sóc chu đáo, an toàn và thoải mái.',1,'2026-07-24 13:15:44','2026-07-24 14:11:33','Hỗ trợ người cao tuổi trong các hoạt động sinh hoạt hằng ngày như ăn uống, vệ sinh cá nhân, đi lại và theo dõi tình trạng sức khỏe cơ bản ngay tại nhà.','Bước 1: Tiếp nhận yêu cầu và xác nhận lịch chăm sóc.\nBước 2: Đánh giá tình trạng sức khỏe và nhu cầu của người cao tuổi.\nBước 3: Tư vấn gói dịch vụ phù hợp cho khách hàng.\nBước 4: Nhân viên đến địa điểm theo thời gian đã hẹn.\nBước 5: Hỗ trợ ăn uống, vệ sinh cá nhân và sinh hoạt hằng ngày.\nBước 6: Theo dõi các chỉ số sức khỏe cơ bản (nếu có yêu cầu).\nBước 7: Báo cáo tình trạng và bàn giao thông tin cho người thân sau khi hoàn thành.','• Gia đình nên cung cấp đầy đủ thông tin về tình trạng sức khỏe và tiền sử bệnh.\n• Chuẩn bị các loại thuốc đang sử dụng (nếu có).\n• Đảm bảo môi trường sinh hoạt an toàn và thuận tiện cho người cao tuổi.\n• Liên hệ ngay với đơn vị cung cấp nếu cần hỗ trợ khẩn cấp.','• Cam kết thực hiện đúng thời gian và nội dung đã đăng ký.\n• Hoàn tiền theo quy định nếu dịch vụ không được cung cấp do lỗi từ phía nhà cung cấp.\n• Mọi phản hồi sẽ được tiếp nhận và xử lý trong vòng 24 giờ.','• Áp dụng cho người cao tuổi từ 60 tuổi trở lên.\n• Khách hàng cần đặt lịch trước tối thiểu 4 giờ.\n• Dịch vụ áp dụng trong khu vực được hỗ trợ.\n• Các trường hợp cần chăm sóc y tế chuyên sâu sẽ được tư vấn sử dụng dịch vụ điều dưỡng phù hợp.','/uploads/services/4_19_6.jfif',0,0,0,0,0,0,0.00,0,0),(7,22,'Dọn dẹp căn hộ theo giờ','Dịch vụ dọn dẹp căn hộ cơ bản được thực hiện bởi đội ngũ nhân viên chuyên nghiệp, hỗ trợ vệ sinh các khu vực sinh hoạt chính như phòng khách, phòng ngủ, nhà bếp và phòng tắm. Dịch vụ phù hợp với khách hàng bận rộn, gia đình nhỏ hoặc những người cần duy trì không gian sống sạch đẹp định kỳ mà không mất nhiều thời gian và công sức.',1,'2026-07-24 13:29:10','2026-07-24 15:16:12','Dịch vụ dọn dẹp căn hộ cơ bản giúp làm sạch và sắp xếp không gian sống, mang lại môi trường gọn gàng, sạch sẽ và thoải mái cho khách hàng.','Bước 1: Tiếp nhận yêu cầu và xác nhận lịch dọn dẹp.\nBước 2: Khảo sát diện tích căn hộ và các yêu cầu đặc biệt của khách hàng.\nBước 3: Chuẩn bị dụng cụ và hóa chất vệ sinh phù hợp.\nBước 4: Tiến hành quét dọn, lau sàn và lau bụi các khu vực chính.\nBước 5: Vệ sinh nhà bếp, phòng tắm và thu gom rác thải.\nBước 6: Sắp xếp gọn gàng các vật dụng trong phạm vi cho phép.\nBước 7: Kiểm tra tổng thể và bàn giao cho khách hàng.','• Bảo quản các vật dụng có giá trị ở nơi an toàn trước khi sử dụng dịch vụ.\n• Thông báo trước nếu có khu vực cần vệ sinh đặc biệt.\n• Nên sử dụng dịch vụ định kỳ để duy trì không gian sống sạch sẽ.\n• Liên hệ ngay với đơn vị cung cấp nếu phát hiện bất kỳ vấn đề nào sau khi bàn giao.','• Cam kết thực hiện đúng nội dung công việc đã đăng ký.\n• Hỗ trợ xử lý và vệ sinh lại miễn phí đối với các hạng mục bị bỏ sót do lỗi của nhân viên trong vòng 24 giờ.\n• Tiếp nhận mọi phản hồi của khách hàng và xử lý trong thời gian sớm nhất.\n• Hoàn tiền theo chính sách nếu dịch vụ không được cung cấp đúng cam kết.','• Áp dụng cho căn hộ có diện tích dưới 100 m².\n• Khách hàng cần đặt lịch trước tối thiểu 2 giờ.\n• Dịch vụ không bao gồm vệ sinh sau xây dựng hoặc xử lý các vết bẩn đặc biệt.\n• Có thể phát sinh phụ phí đối với các yêu cầu ngoài phạm vi dịch vụ cơ bản.','/uploads/services/5_22_7.jpg',0,0,0,0,0,0,0.00,0,0),(8,22,'Dọn dẹp nhà cửa trọn gói','Dịch vụ dọn dẹp nhà cửa trọn gói bao gồm vệ sinh toàn bộ các khu vực trong nhà như phòng khách, phòng ngủ, nhà bếp, phòng tắm, cầu thang và ban công. Đội ngũ nhân viên chuyên nghiệp sẽ sử dụng dụng cụ và hóa chất phù hợp để làm sạch hiệu quả, mang lại không gian sống tiện nghi, an toàn và thoải mái cho cả gia đình. Dịch vụ phù hợp cho nhà phố, căn hộ, biệt thự và có thể sử dụng định kỳ hoặc theo nhu cầu.',1,'2026-07-24 13:29:38','2026-07-24 16:57:33','Dịch vụ dọn dẹp nhà cửa trọn gói cung cấp giải pháp vệ sinh toàn diện cho ngôi nhà của bạn, giúp không gian sống luôn sạch sẽ, ngăn nắp và thoáng mát mà không cần tốn nhiều thời gian và công sức.','Bước 1: Tiếp nhận yêu cầu và xác nhận lịch hẹn với khách hàng.\nBước 2: Khảo sát diện tích, số phòng và các yêu cầu vệ sinh đặc biệt.\nBước 3: Chuẩn bị đầy đủ dụng cụ và hóa chất vệ sinh chuyên dụng.\nBước 4: Tiến hành vệ sinh phòng khách, phòng ngủ và các khu vực sinh hoạt chung.\nBước 5: Vệ sinh nhà bếp, phòng tắm, cửa kính và các thiết bị gia dụng cơ bản.\nBước 6: Thu gom rác, sắp xếp đồ đạc trong phạm vi cho phép.\nBước 7: Kiểm tra chất lượng vệ sinh và bàn giao cho khách hàng.','• Bảo quản các tài sản có giá trị trước khi nhân viên đến làm việc.\n• Thông báo trước về các khu vực cần vệ sinh đặc biệt hoặc hạn chế tiếp cận.\n• Nên sử dụng dịch vụ định kỳ để duy trì môi trường sống sạch sẽ.\n• Liên hệ với đơn vị cung cấp nếu cần hỗ trợ hoặc phản hồi sau khi sử dụng dịch vụ.','• Cam kết thực hiện đúng các hạng mục đã đăng ký trong gói dịch vụ.\n• Hỗ trợ vệ sinh lại miễn phí đối với các khu vực bị bỏ sót do lỗi của nhân viên trong vòng 24 giờ.\n• Tiếp nhận và xử lý mọi phản hồi của khách hàng trong thời gian sớm nhất.\n• Hoàn tiền theo chính sách nếu dịch vụ không được cung cấp đúng cam kết.','• Áp dụng cho nhà ở, căn hộ, nhà phố và biệt thự.\n• Khách hàng cần đặt lịch trước tối thiểu 4 giờ.\n• Dịch vụ không bao gồm vệ sinh sau xây dựng hoặc xử lý chất thải nguy hại.\n• Có thể phát sinh phụ phí đối với nhà có diện tích lớn hoặc yêu cầu vệ sinh chuyên sâu.','/uploads/services/5_22_8.jfif',1,0,0,0,0,1,5.00,1,5),(9,23,'Vệ sinh sofa ','',1,'2026-07-24 13:30:07','2026-07-24 13:30:07','','','','','','/uploads/services/5_23_9.jpg',0,0,0,0,0,0,0.00,0,0),(10,23,'Phục hồi nệm cao xu ','',1,'2026-07-24 13:31:00','2026-07-24 13:31:00','','','','','','/uploads/services/5_23_10.jfif',0,0,0,0,0,0,0.00,0,0),(11,16,'Nail mắt mèo đen huyền bí','Dịch vụ Nail mắt mèo đen huyền bí mang đến bộ móng cá tính, sang trọng với hiệu ứng ánh sáng chuyển động độc đáo. Kỹ thuật viên sử dụng sơn gel mắt mèo chất lượng cao kết hợp nam châm chuyên dụng để tạo đường sáng sâu và sắc nét trên bề mặt móng.\nKhách hàng được tư vấn kiểu dáng móng, tông màu đen phù hợp với màu da và phong cách cá nhân. Có thể lựa chọn thêm các chi tiết trang trí như kim tuyến, đá nhỏ, đường viền bạc hoặc họa tiết ánh sao để tạo điểm nhấn.\nQuy trình được thực hiện bằng dụng cụ đã vệ sinh và khử khuẩn, đảm bảo an toàn và hạn chế ảnh hưởng đến móng thật. Bộ móng có độ bóng cao, màu sắc bền đẹp và phù hợp sử dụng trong nhiều dịp khác nhau.',1,'2026-07-27 16:27:44','2026-07-27 16:31:45','Mẫu nail mắt mèo tông đen sang trọng, tạo hiệu ứng ánh sáng huyền bí và nổi bật, phù hợp với tiệc tối, sự kiện hoặc phong cách cá tính.','Bước 1: Tiếp nhận yêu cầu và tư vấn kiểu dáng, độ dài cũng như mẫu nail phù hợp.\nBước 2: Kiểm tra tình trạng móng thật và làm sạch bề mặt móng.\nBước 3: Cắt da thừa, dũa móng và tạo dáng theo lựa chọn của khách hàng.\nBước 4: Làm nhám nhẹ bề mặt móng và sử dụng dung dịch cân bằng móng.\nBước 5: Sơn lớp nền bảo vệ móng và làm khô bằng đèn chuyên dụng.\nBước 6: Sơn gel màu đen, điều chỉnh độ đậm phù hợp và làm khô từng lớp.\nBước 7: Sơn lớp gel mắt mèo và sử dụng nam châm để tạo hiệu ứng ánh sáng.\nBước 8: Trang trí thêm kim tuyến, đá hoặc họa tiết theo mẫu đã chọn nếu có.\nBước 9: Phủ lớp gel bảo vệ, làm khô và kiểm tra độ hoàn thiện.\nBước 10: Dưỡng viền móng, vệ sinh tay và hướng dẫn khách hàng chăm sóc móng sau dịch vụ.','• Hạn chế tiếp xúc với nước nóng và hóa chất trong 6 giờ đầu sau khi làm móng.\n• Không dùng móng để cạy, mở nắp hoặc tác động lên các vật cứng.\n• Nên đeo găng tay khi giặt đồ, rửa chén hoặc tiếp xúc với chất tẩy rửa.\n• Sử dụng dầu dưỡng viền móng mỗi ngày để hạn chế khô da và bong tróc.\n• Không tự bóc lớp gel vì có thể làm tổn thương bề mặt móng thật.\n• Nên quay lại kiểm tra hoặc tháo gel đúng kỹ thuật sau khoảng 3–4 tuần.','• Hỗ trợ sửa miễn phí trong vòng 3 ngày nếu lớp gel bị bong, tróc hoặc mất đá do lỗi kỹ thuật.\n• Chính sách bảo hành không áp dụng đối với móng bị gãy do va đập mạnh, cạy vật cứng hoặc tiếp xúc hóa chất không đúng hướng dẫn.\n• Khách hàng cần cung cấp hình ảnh tình trạng móng và mã đặt lịch để được hỗ trợ.\n• Mỗi dịch vụ được hỗ trợ bảo hành tối đa một lần.\n• Các yêu cầu thay đổi màu sắc, kiểu dáng hoặc mẫu trang trí sau khi hoàn thành không thuộc phạm vi bảo hành.','• Khách hàng cần đặt lịch trước tối thiểu 2 giờ.\n• Giá niêm yết áp dụng cho bộ móng có độ dài tự nhiên hoặc nối móng ở mức cơ bản.\n• Có thể phát sinh phụ phí khi khách hàng yêu cầu nối móng dài, đính nhiều đá, vẽ họa tiết phức tạp hoặc tháo bộ móng cũ.\n• Khách hàng cần thông báo trước nếu móng đang bị tổn thương, viêm, nấm hoặc có dấu hiệu kích ứng.\n• Dịch vụ có thể được thực hiện tại cửa hàng hoặc tại nhà trong khu vực nhà cung cấp hỗ trợ.\n• Chi phí di chuyển có thể được tính thêm đối với địa điểm ngoài phạm vi phục vụ tiêu chuẩn.','/uploads/services/3_16_11.webp',0,0,0,0,0,0,0.00,0,0);
/*!40000 ALTER TABLE `services` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `statistic_events`
--

DROP TABLE IF EXISTS `statistic_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `statistic_events` (
  `event_id` bigint NOT NULL AUTO_INCREMENT,
  `created_at` datetime(6) NOT NULL,
  `event_type` enum('BOOKING_COMPLETED','REVIEW_CREATED') NOT NULL,
  `package_id` bigint DEFAULT NULL,
  `reference_id` bigint NOT NULL,
  `service_id` bigint NOT NULL,
  PRIMARY KEY (`event_id`),
  UNIQUE KEY `uk_statistic_event_type_reference` (`event_type`,`reference_id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `statistic_events`
--

LOCK TABLES `statistic_events` WRITE;
/*!40000 ALTER TABLE `statistic_events` DISABLE KEYS */;
INSERT INTO `statistic_events` VALUES (1,'2026-07-24 23:35:39.626469','BOOKING_COMPLETED',10,1,8),(2,'2026-07-24 23:57:33.311905','REVIEW_CREATED',10,7,8),(3,'2026-07-25 16:12:51.036958','BOOKING_COMPLETED',3,2,5),(4,'2026-07-25 17:19:29.005356','REVIEW_CREATED',3,8,5);
/*!40000 ALTER TABLE `statistic_events` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-09-23 20:46:00
