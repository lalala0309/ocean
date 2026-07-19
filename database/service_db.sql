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
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_categories`
--

LOCK TABLES `service_categories` WRITE;
/*!40000 ALTER TABLE `service_categories` DISABLE KEYS */;
INSERT INTO `service_categories` VALUES (1,NULL,'Làm đẹp',1,'2026-05-31 19:33:00','Làm đẹp',NULL),(2,NULL,'Chăm sóc thú cưng',1,'2026-05-31 19:33:15','Bao gồm các dịch vụ chăm sóc tại nhà cho thú cưng',NULL),(3,NULL,'Dọn dẹp nhà cửa',1,'2026-05-31 19:34:20','Dọn dẹp vệ sinh nhà cửa',NULL),(4,NULL,'Bảo trì thiết bị gia dụng',1,'2026-05-31 19:34:34',NULL,NULL),(5,NULL,'Nấu ăn',1,'2026-05-31 19:42:04',NULL,NULL),(7,2,'Tắm thú cưng',1,'2026-06-09 02:02:07','Sử dụng sữa tắm và dầu gọi chuyên dụng cho chú cưng tại nhà',4),(8,2,'Cắt tỉa lông',1,'2026-06-09 02:02:59','Các giống như Poodle, Shih Tzu, Pomeranian thường được tạo kiểu thời trang; boss mèo Ba Tư, Maine Coon có thể cắt gọn mùa hè để thoáng mát. Một số spa cho chó gần đây còn cung cấp dịch vụ nhuộm lông an toàn bằng thuốc nhuộm thực vật, tạo màu sắc nổi bật cho boss.',4),(9,2,'Vệ sinh tai',1,'2026-06-09 02:04:00','Sử dụng dung dịch rửa tai chuyên dụng, thấm ướt bông y tế và lau nhẹ phần tai ngoài. Không nên dùng tăm bông thông thường đâm sâu vào ống tai vì có thể làm tổn thương màng nhĩ của boss. Nếu phát hiện mùi hôi bất thường, dịch tiết vàng hoặc đỏ, nhân viên sẽ khuyến cáo sen đưa boss đi khám bác sĩ.',4),(10,2,'Cắt mong chân',1,'2026-06-09 20:15:24','Cắt móng cho thú cưng ',4),(11,2,'Nhuộm lông',1,'2026-06-13 05:21:42','Nhuộm lông lên màu cho thú cưng',4),(12,1,'Làm tóc ',1,'2026-06-22 17:43:31','Cung cấp các dịch vụ chăm sóc và tạo kiểu tóc tại nhà như cắt, gội, uốn, duỗi, nhuộm, phục hồi tóc và tạo kiểu cho các dịp đặc biệt.',5),(13,1,'Chăm sóc da mặt',1,'2026-06-22 17:43:49','Dịch vụ chăm sóc da chuyên sâu giúp làm sạch, dưỡng ẩm, cải thiện tình trạng da, hỗ trợ điều trị mụn và mang lại làn da khỏe mạnh, tươi sáng.',5),(14,1,'Trang điểm ',1,'2026-06-22 17:44:03','Dịch vụ trang điểm chuyên nghiệp tại nhà dành cho tiệc, sự kiện, chụp ảnh, cô dâu hoặc nhu cầu trang điểm hằng ngày với phong cách phù hợp từng khách hàng.',5),(15,1,'Làm nail',1,'2026-06-22 17:44:17','Bao gồm các dịch vụ chăm sóc móng tay, móng chân, sơn thường, sơn gel, đắp móng, vẽ nail nghệ thuật và dưỡng móng giúp đôi tay, đôi chân luôn đẹp và khỏe.',5);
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
) ENGINE=InnoDB AUTO_INCREMENT=38 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_images`
--

LOCK TABLES `service_images` WRITE;
/*!40000 ALTER TABLE `service_images` DISABLE KEYS */;
INSERT INTO `service_images` VALUES (19,1,'/uploads/services/14_7_1_1.jfif',NULL,1,'2026-06-13 05:15:10'),(20,1,'/uploads/services/14_7_1_2.jfif',NULL,2,'2026-06-13 05:15:10'),(21,1,'/uploads/services/14_7_1_3.jfif',NULL,3,'2026-06-13 05:15:10'),(22,1,'/uploads/services/14_7_1_4.jfif',NULL,4,'2026-06-13 05:15:10'),(23,1,'/uploads/services/14_7_1_5.jpg',NULL,5,'2026-06-13 05:15:10'),(24,12,'/uploads/services/14_11_12_1.jfif',NULL,1,'2026-06-13 05:31:27'),(25,12,'/uploads/services/14_11_12_2.webp',NULL,2,'2026-06-13 05:31:27'),(26,12,'/uploads/services/14_11_12_3.webp',NULL,3,'2026-06-13 05:31:27'),(27,13,'/uploads/services/14_7_13_1.jfif',NULL,1,'2026-06-13 05:39:41'),(28,13,'/uploads/services/14_7_13_2.jpg',NULL,2,'2026-06-13 05:39:41'),(29,13,'/uploads/services/14_7_13_3.jfif',NULL,3,'2026-06-13 05:39:41'),(30,13,'/uploads/services/14_7_13_4.jfif',NULL,4,'2026-06-13 05:39:41'),(31,13,'/uploads/services/14_7_13_5.jpg',NULL,5,'2026-06-13 05:39:41'),(32,13,'/uploads/services/14_7_13_6.webp',NULL,6,'2026-06-13 05:39:41'),(33,14,'/uploads/services/14_8_14_1.jpg',NULL,1,'2026-06-13 05:52:16'),(34,14,'/uploads/services/14_8_14_2.jfif',NULL,2,'2026-06-13 05:52:16'),(35,14,'/uploads/services/14_8_14_3.png',NULL,3,'2026-06-13 05:52:16'),(36,14,'/uploads/services/14_8_14_4.jfif',NULL,4,'2026-06-13 05:52:16'),(37,14,'/uploads/services/14_8_14_5.jpg',NULL,5,'2026-06-13 05:52:16');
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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_packages`
--

LOCK TABLES `service_packages` WRITE;
/*!40000 ALTER TABLE `service_packages` DISABLE KEYS */;
INSERT INTO `service_packages` VALUES (1,12,7,'vip','xịn',1000000.00,80,'gói',1,'2026-06-09 22:23:11','2026-06-09 22:23:11',0,0,0,0,0,0,0.00,0,0),(2,12,7,'Ko vip','Hong oke bằng xịn',990093.00,80,'hdhhd',0,'2026-06-09 22:23:31','2026-06-09 22:25:46',0,0,0,0,0,0,0.00,0,0),(4,1,7,'Phổ thông ','Sử dụng các loại sữa tắm thông dụng.',40000.00,90,'gói',1,'2026-06-09 22:30:34','2026-07-11 22:01:51',2,1,0,0,0,2,3.67,3,11),(5,1,7,'Cao cấp','Sử dụng sữa tắm cao cấp kèm theo massage cho boss',50000.00,90,'4',1,'2026-06-09 22:32:35','2026-07-10 10:23:54',1,0,0,0,0,0,0.00,0,0),(6,15,15,'Cơ bản','Làm sạch và tạo dáng móng kết hợp sơn gel mắt mèo màu đỏ rực rỡ, hoàn thiện với lớp phủ bóng giúp móng sáng đẹp, bền màu và phù hợp cho mọi dịp.',150000.00,60,'bộ',1,'2026-06-22 17:49:23','2026-07-12 22:39:20',1,0,0,0,0,0,0.00,0,0),(7,16,5,'Cơ bản ','',100000.00,60,'lần ',1,'2026-07-15 05:03:35','2026-07-15 05:03:35',0,0,0,0,0,0,0.00,0,0);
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_packages_discounts`
--

LOCK TABLES `service_packages_discounts` WRITE;
/*!40000 ALTER TABLE `service_packages_discounts` DISABLE KEYS */;
INSERT INTO `service_packages_discounts` VALUES (1,NULL,'PERCENT',20.00,'2026-07-14 17:00:00','2026-07-31 16:59:59',1,'2026-07-15 06:02:26','SERVICE',1),(2,4,'FIXED',5000.00,'2026-07-14 17:00:00','2026-07-31 16:59:59',0,'2026-07-15 06:06:11','PACKAGE',1),(3,5,'FIXED',20000.00,'2026-07-15 10:22:00','2026-07-15 10:27:00',1,'2026-07-15 10:23:11','PACKAGE',1);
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
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `services`
--

LOCK TABLES `services` WRITE;
/*!40000 ALTER TABLE `services` DISABLE KEYS */;
INSERT INTO `services` VALUES (1,7,'Tắm thú cưng cơ bản','Dịch vụ tắm sử dụng sữa tắm chuyên dụng cho chó mèo, giúp làm sạch sâu lông và da, loại bỏ ve rận nhẹ và mùi hôi. Phù hợp cho thú cưng từ nhỏ đến lớn, không bệnh da liễu.',1,'2026-06-09 04:36:41','2026-07-14 13:31:36','Tắm sạch lông, loại bỏ bụi bẩn và mùi hôi cho boss','Bước 1: Kiểm tra tình trạng lông và da\nBước 2: Chải lông gỡ rối\nBước 3: Tắm bằng sữa tắm chuyên dụng\nBước 4: Sấy khô và vệ sinh tai, móng','Tránh cho thú cưng ra gió, nơi bụi bẩn ngay sau khi tắm','Không áp dụng','Thú cưng không bị bệnh da liễu nặng','/uploads/services/14_7_1.jfif',3,1,0,0,0,2,3.67,3,11),(12,11,'Nhuộm lông gấu trúc ','Dịch vụ tạo kiểu nhuộm lông phong cách gấu trúc an toàn, sử dụng thuốc hữu cơ, phù hợp nhiều giống chó lông sáng màu, giúp thú cưng nổi bật và dễ thương hơn',1,'2026-06-09 20:11:45','2026-06-13 05:31:27','Nhuộm lông gấu trúc phong cách cao cấp cho chó mèo','Bước 1: Kiểm tra tổng quát thú cưng. Kiểm tra tình trạng da (viêm, nấm, dị ứng). Kiểm tra độ khỏe của lông (khô, rụng, xơ). Xác định nền màu lông có phù hợp nhuộm không. Tư vấn kiểu gấu trúc phù hợp theo giống chó\nBước 2: Tư vấn & thiết kế mẫu. Chọn kiểu: toàn thân / một phần / cách điệu. Đánh dấu vùng cần nhuộm trên lông\nThống nhất tone đen – trắng và độ đậm nhạt\nBước 3: Tắm vệ sinh bắt buộc (khuyến nghị kèm gói tắm). Khuyến khích sử dụng gói tắm chuyên sâu trước nhuộm\nBước 4: Pha màu & tạo hình nhuộm\nPha màu hữu cơ theo tỉ lệ an toàn\nChe chắn vùng không nhuộm. Nhuộm theo từng lớp để lên màu chuẩn gấu trúc.\nBước 5: Sấy tạo kiểu & hoàn thiện\nSấy định hình lông\nChải tạo form gấu trúc rõ nét\nKiểm tra lại tổng thể màu sắc\nDưỡng lông bằng tinh dầu an toàn','Không tắm lại trong 3–5 ngày\nTránh đi mưa hoặc ẩm ướt\nKhông dùng sữa tắm mạnh trong 1 tuần','Giữ màu 7–10 ngày tùy chất lông\nHỗ trợ chỉnh lại màu miễn phí nếu phai không đều trong 48h đầu','Thú cưng trên 3 tháng tuổi\nKhông dị ứng hóa chất\nKhông mắc bệnh da liễu nặng\nLông đủ dài để tạo kiểu','/uploads/services/14_11_12.webp',0,0,0,0,0,0,0.00,0,0),(13,7,'Tỉa lông phong cách con cừu','Dịch vụ tỉa lông phong cách “cừu bông” (Sheep Style) giúp thú cưng có bộ lông được tạo hình tròn, xù nhẹ và đều như lông cừu. Phù hợp với các giống chó lông dày hoặc lông xoăn tự nhiên.Phù hợp nhất với Poodle (Toy, Mini, Standard), Bichon Frise, Pomeranian, Shih Tzu,Maltese\n',1,'2026-06-13 05:39:40','2026-06-13 05:39:40','Tạo kiểu tỉa lông xoăn bông như cừu, giúp thú cưng trở nên đáng yêu, gọn gàng và dễ chăm sóc hơn.','Bước 1: Kiểm tra tổng quát\nKiểm tra da (viêm, nấm, ký sinh trùng)\nKiểm tra độ rối và độ dày lông\nĐánh giá kiểu dáng phù hợp khuôn mặt và body\nBước 2: Tắm vệ sinh làm sạch\nTắm bằng sữa tắm chuyên dụng\nGỡ rối lông nhẹ nhàng\nSấy khô hoàn toàn trước khi tỉa\nBước 3: Tỉa tạo form cừu bông\nTỉa body theo dáng tròn mềm\nTạo form đầu tròn như “cừu bông”\nTỉa chân gọn nhưng vẫn giữ độ xù\nCân đối tổng thể theo giống chó\nBước 4: Hoàn thiện & tạo kiểu\nChỉnh sửa chi tiết lần cuối\nChải phồng tạo độ bông tự nhiên\nDưỡng lông bằng tinh dầu an toàn','Tránh tắm lại trong 2–3 ngày đầu\nChải lông nhẹ mỗi ngày để giữ form\nHạn chế để thú cưng chạy trong môi trường bẩn','Hỗ trợ chỉnh sửa form trong 48 giờ nếu chưa đúng kiểu\nKhông bảo hành trong trường hợp thú cưng tự làm rối lông ','Thú cưng trên 3 tháng tuổi\nKhông mắc bệnh da liễu nặng\nLông đủ dài để tạo form cừu bông','/uploads/services/14_7_13.jpeg',0,0,0,0,0,0,0.00,0,0),(14,8,'Cạo lông thú cưng','Dịch vụ cạo lông thú cưng sử dụng tông đơ chuyên dụng để cắt ngắn hoặc cạo bỏ lớp lông dày, giúp thú cưng thoải mái hơn trong thời tiết nóng, hạn chế vi khuẩn, ký sinh trùng và rối lông.\n\nTùy theo nhu cầu, có thể thực hiện:\n\nCạo sát toàn thân (mùa hè, vệ sinh mạnh)\nCạo gọn 1 phần (bụng, chân, vùng bẩn)\nCạo tạo kiểu nhẹ giữ thẩm mỹ ',1,'2026-06-13 05:52:16','2026-06-13 05:52:16','Dịch vụ cạo lông giúp loại bỏ lớp lông dày, giảm nóng, giảm rụng và giữ vệ sinh cho thú cưng. ','Bước 1: Kiểm tra sức khỏe da & lông\nKiểm tra ký sinh trùng (bọ chét, ve)\nKiểm tra viêm da, mẩn đỏ\nĐánh giá độ rối và độ dày lông\nBước 2: Tắm vệ sinh (khuyến nghị)\nTắm sạch bụi bẩn, dầu thừa\nGỡ rối lông trước khi cạo\nSấy khô hoàn toàn\nBước 3: Cạo lông theo yêu cầu\nDùng tông đơ chuyên dụng an toàn\nCạo theo vùng hoặc toàn thân\nĐiều chỉnh độ dài theo yêu cầu khách\nTránh vùng da nhạy cảm\nBước 4: Hoàn thiện & dưỡng da\nVệ sinh lại lông vụn\nDưỡng da bằng tinh dầu an toàn\nKiểm tra tổng thể lần cuối','Tránh nắng gắt trong 1–2 ngày đầu\nKhông tắm lại trong 2–3 ngày\nTheo dõi da nếu có dấu hiệu đỏ hoặc kích ứng nhẹ','Hỗ trợ chỉnh sửa nếu cạo chưa đều trong 24–48 giờ\nKhông bảo hành kích ứng do cơ địa thú cưng','Thú cưng trên 3 tháng tuổi\nKhông mắc bệnh da liễu nặng\nLông đủ dài để thực hiện cạo','/uploads/services/14_8_14.webp',0,0,0,0,0,0,0.00,0,0),(15,15,'Nail mắt mèo đỏ rực rỡ','',1,'2026-06-22 17:46:44','2026-07-12 22:39:20','','','','','','/uploads/services/15_15_15.jpg',1,0,0,0,0,0,0.00,0,0),(16,12,'Làm tóc cho cóc ','',1,'2026-07-15 05:03:16','2026-07-15 05:03:16','','','','','','/uploads/services/15_12_16.png',0,0,0,0,0,0,0.00,0,0),(17,14,'Makeup kiểu nhật ','',1,'2026-07-15 05:04:13','2026-07-15 05:04:13','','','','','','/uploads/services/15_14_17.jpg',0,0,0,0,0,0,0.00,0,0);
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
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `statistic_events`
--

LOCK TABLES `statistic_events` WRITE;
/*!40000 ALTER TABLE `statistic_events` DISABLE KEYS */;
INSERT INTO `statistic_events` VALUES (1,'2026-07-10 17:23:17.217373','REVIEW_CREATED',4,1,1),(2,'2026-07-10 17:23:53.629290','BOOKING_COMPLETED',5,1,1),(3,'2026-07-12 04:11:13.997166','BOOKING_COMPLETED',4,15,1),(4,'2026-07-12 04:19:32.108699','REVIEW_CREATED',4,42,1),(5,'2026-07-12 05:01:25.684923','BOOKING_COMPLETED',4,16,1),(6,'2026-07-12 05:01:50.990727','REVIEW_CREATED',4,44,1),(7,'2026-07-13 05:39:20.294056','BOOKING_COMPLETED',6,11,15);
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

-- Dump completed on 2026-07-16 20:28:42
