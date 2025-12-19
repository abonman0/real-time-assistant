-- MySQL dump 10.13  Distrib 8.0.44, for macos15 (arm64)
--
-- Host: localhost    Database: speaking_partner_db
-- ------------------------------------------------------
-- Server version	8.0.44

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
-- Table structure for table `conversations`
--

DROP TABLE IF EXISTS `conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conversations` (
  `id` varchar(36) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `mode` varchar(255) NOT NULL DEFAULT 'free',
  `level` varchar(255) DEFAULT NULL,
  `status` varchar(255) NOT NULL DEFAULT 'active',
  `startedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `endedAt` datetime DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_a9b3b5d51da1c75242055338b59` (`userId`),
  CONSTRAINT `FK_a9b3b5d51da1c75242055338b59` FOREIGN KEY (`userId`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversations`
--

LOCK TABLES `conversations` WRITE;
/*!40000 ALTER TABLE `conversations` DISABLE KEYS */;
INSERT INTO `conversations` VALUES ('0565351a-9820-482a-91fe-5af1addde365','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 01:22:12.664925','2025-12-16 01:22:12.664925',NULL),('05b6db1d-6325-456d-a88b-358595c56739','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 00:28:55.306027','2025-12-16 00:28:55.306027',NULL),('177c9610-8228-4153-888c-0d63359b66c5','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-18 01:41:16.158264','2025-12-18 01:41:16.158264',NULL),('27dacdc0-d909-4e5c-b986-049f473e2714','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 00:29:08.355375','2025-12-16 00:29:08.355375',NULL),('28517b14-c058-4910-8656-0e82bab62900','cf1a1154-959a-4dcb-90fb-bdf2c19fb834','interview','C2','active','2025-12-19 15:00:30.998650','2025-12-19 15:00:30.998650',NULL),('6376198f-ee11-488e-888b-f8f802967df2','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 17:57:54.095107','2025-12-16 17:57:54.095107',NULL),('63e4d041-674a-40a0-8453-c9f6933379da','cf1a1154-959a-4dcb-90fb-bdf2c19fb834','interview','C2','active','2025-12-19 15:13:25.310208','2025-12-19 15:13:25.310208',NULL),('b8740c56-780a-4424-843c-41b8e669d911','cf1a1154-959a-4dcb-90fb-bdf2c19fb834','daily','C2','active','2025-12-19 14:46:02.124836','2025-12-19 14:46:02.124836',NULL),('bac0ac3d-a077-43ee-a623-0716830dd09d','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 00:28:23.336868','2025-12-16 00:28:23.336868',NULL),('daec2ebe-3877-4a91-b94f-0716424e9ae8','cf1a1154-959a-4dcb-90fb-bdf2c19fb834','daily','C2','active','2025-12-19 14:46:54.424375','2025-12-19 14:46:54.424375',NULL),('dc0798ab-52ef-4d9e-b537-99dea1ebad30','26ee8043-247c-479f-8fed-db36c3214c63','daily','B1','active','2025-12-16 22:32:12.377212','2025-12-16 22:32:12.377212',NULL);
/*!40000 ALTER TABLE `conversations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `messages`
--

DROP TABLE IF EXISTS `messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `messages` (
  `id` varchar(36) NOT NULL,
  `conversationId` varchar(255) NOT NULL,
  `role` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `feedback` text,
  `grammarScore` int DEFAULT NULL,
  `pronunciationScore` int DEFAULT NULL,
  `fluencyScore` int DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `FK_e5663ce0c730b2de83445e2fd19` (`conversationId`),
  CONSTRAINT `FK_e5663ce0c730b2de83445e2fd19` FOREIGN KEY (`conversationId`) REFERENCES `conversations` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `messages`
--

LOCK TABLES `messages` WRITE;
/*!40000 ALTER TABLE `messages` DISABLE KEYS */;
INSERT INTO `messages` VALUES ('01e6dcf9-5276-4ac2-a792-9c2b6e7547a6','177c9610-8228-4153-888c-0d63359b66c5','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-18 01:41:17.691168','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('06042fe6-4af6-4ed5-87b7-ba4176a7f676','daec2ebe-3877-4a91-b94f-0716424e9ae8','user','Tell me about your day','2025-12-19 14:47:07.160422',NULL,NULL,NULL,NULL),('082d88ec-dfb9-454d-b871-c468511c09d4','b8740c56-780a-4424-843c-41b8e669d911','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-19 14:46:08.686151','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('0fd0e6a2-a9dd-46f7-9a38-21d084737394','6376198f-ee11-488e-888b-f8f802967df2','user','fdgfd','2025-12-16 17:57:55.595887',NULL,NULL,NULL,NULL),('1118d177-bba7-4f14-8532-3f13882845ee','6376198f-ee11-488e-888b-f8f802967df2','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 17:58:00.463345','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('126a9e95-7e36-4c53-89a9-9108f6f744fb','6376198f-ee11-488e-888b-f8f802967df2','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 17:57:55.610193','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('34b9a8cd-a4e6-4bdf-96cc-62731e7a4af4','dc0798ab-52ef-4d9e-b537-99dea1ebad30','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 22:32:15.200734','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('4fc43cdf-e136-4512-afc0-edb326a22ebf','27dacdc0-d909-4e5c-b986-049f473e2714','user','naber','2025-12-16 00:29:10.958409',NULL,NULL,NULL,NULL),('4fefeacc-8d6f-44ef-8353-917c78f754a6','0565351a-9820-482a-91fe-5af1addde365','user','dsfdsfdsf','2025-12-16 01:22:14.375415',NULL,NULL,NULL,NULL),('56a6a755-acf4-4347-a40d-48dafa91f1c8','27dacdc0-d909-4e5c-b986-049f473e2714','user','fds','2025-12-16 00:29:15.021795',NULL,NULL,NULL,NULL),('5ac3a352-28bb-4ee2-8cef-9224dd08d36b','dc0798ab-52ef-4d9e-b537-99dea1ebad30','user','fkjdsfjkdskjfdsjlkf','2025-12-16 22:32:17.071511',NULL,NULL,NULL,NULL),('5e24e7d5-dd3a-45c7-89fa-0021c35f02b5','6376198f-ee11-488e-888b-f8f802967df2','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 17:58:02.143933','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('5f64210f-4f15-4cb4-b6ca-87ff8837b768','27dacdc0-d909-4e5c-b986-049f473e2714','ai','Söylediğini duydum: \"fdsf\". Ben henüz gerçek bir yapay zeka değilim, veritabanı testiyim!','2025-12-16 00:29:13.888109',NULL,NULL,NULL,NULL),('697d8966-9a88-4598-a534-a136dc5666ce','27dacdc0-d909-4e5c-b986-049f473e2714','ai','Söylediğini duydum: \"naber\". Ben henüz gerçek bir yapay zeka değilim, veritabanı testiyim!','2025-12-16 00:29:10.972929',NULL,NULL,NULL,NULL),('6a3befae-1eab-4cc2-bd8d-b57fe14e4fb5','dc0798ab-52ef-4d9e-b537-99dea1ebad30','user','kfldsjlkfdsjlkfjdskl','2025-12-16 22:32:15.172752',NULL,NULL,NULL,NULL),('7c18619d-517c-4cac-8a07-e130ec2395d6','dc0798ab-52ef-4d9e-b537-99dea1ebad30','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 22:32:17.080570','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('8cacea18-4262-41ff-9ace-82fe90f489ee','6376198f-ee11-488e-888b-f8f802967df2','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 17:58:00.893688','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('8e97d23e-b724-402c-b4af-181e3e792dc7','0565351a-9820-482a-91fe-5af1addde365','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 01:22:16.319881','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('900c3581-19b2-4c5e-adb2-383c332b5d6c','27dacdc0-d909-4e5c-b986-049f473e2714','ai','Söylediğini duydum: \"s\". Ben henüz gerçek bir yapay zeka değilim, veritabanı testiyim!','2025-12-16 00:29:14.820772',NULL,NULL,NULL,NULL),('90765c3a-d764-468f-9c7c-914e5a2bcedd','6376198f-ee11-488e-888b-f8f802967df2','user','fds','2025-12-16 17:58:02.125245',NULL,NULL,NULL,NULL),('91724be7-e2e8-47fb-83ab-5276c08050c5','27dacdc0-d909-4e5c-b986-049f473e2714','ai','Söylediğini duydum: \"fds\". Ben henüz gerçek bir yapay zeka değilim, veritabanı testiyim!','2025-12-16 00:29:15.029727',NULL,NULL,NULL,NULL),('93b3a402-f505-414a-8dc3-e9a755857c0e','6376198f-ee11-488e-888b-f8f802967df2','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 17:58:01.287417','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('9904c625-3d7c-410c-a545-47bc36e420ad','177c9610-8228-4153-888c-0d63359b66c5','user','dffds','2025-12-18 01:41:17.666648',NULL,NULL,NULL,NULL),('a5d384c4-eb90-4533-b1e7-178f0c7e43fe','0565351a-9820-482a-91fe-5af1addde365','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-16 01:22:14.386212','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('a91d2836-3eda-4162-ab96-66c4914b50f8','27dacdc0-d909-4e5c-b986-049f473e2714','user','fdsf','2025-12-16 00:29:13.878435',NULL,NULL,NULL,NULL),('b36b139a-8aae-4204-90a2-553d2702132b','b8740c56-780a-4424-843c-41b8e669d911','user','Tell me about your day','2025-12-19 14:46:08.679617',NULL,NULL,NULL,NULL),('b8a6b572-faf9-4815-aa58-ba312f724d02','27dacdc0-d909-4e5c-b986-049f473e2714','user','s','2025-12-16 00:29:14.800520',NULL,NULL,NULL,NULL),('c07fc4ef-fa7b-4e1d-af49-4630c52ed7d9','daec2ebe-3877-4a91-b94f-0716424e9ae8','ai','Harika! Bu bir veritabanı test cevabıdır. Veri mimarisi sorunsuz çalışıyor.','2025-12-19 14:47:07.168211','Gayet iyi, ancak \'doing\' yerine \'making\' kullanmalısın.',85,88,90),('c0ed1574-3b6a-4c4d-b4fc-c7d2c2bd24c7','6376198f-ee11-488e-888b-f8f802967df2','user','fds','2025-12-16 17:58:01.268511',NULL,NULL,NULL,NULL),('d2347c8b-134f-48ff-b68b-23697e30134c','0565351a-9820-482a-91fe-5af1addde365','user','fdsfds','2025-12-16 01:22:16.301012',NULL,NULL,NULL,NULL),('e671908d-23dc-4e35-8b99-c5cef0131f76','6376198f-ee11-488e-888b-f8f802967df2','user','dsfdsfs','2025-12-16 17:58:00.444898',NULL,NULL,NULL,NULL),('f2344952-7b27-4eea-b3a2-c9e844836eee','6376198f-ee11-488e-888b-f8f802967df2','user','fds','2025-12-16 17:58:00.875616',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `id` varchar(36) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `type` varchar(50) NOT NULL,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `read` tinyint NOT NULL DEFAULT '0',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  KEY `FK_692a909ee0fa9383e7859f9b406` (`userId`),
  CONSTRAINT `FK_692a909ee0fa9383e7859f9b406` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES ('5ee3deb8-f37a-4e5a-8e8c-412233c43217','cf1a1154-959a-4dcb-90fb-bdf2c19fb834','success','Welcome to SpeakAI! ?','Welcome, ceren ! Your account has been created successfully. Start your English learning journey today!',0,'2025-12-18 23:48:46.205743');
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_performance`
--

DROP TABLE IF EXISTS `user_performance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_performance` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` varchar(255) NOT NULL,
  `practiceTime` decimal(10,1) NOT NULL DEFAULT '0.0',
  `sessionsCompleted` int NOT NULL DEFAULT '0',
  `averageScore` int NOT NULL DEFAULT '0',
  `improvementRate` int NOT NULL DEFAULT '0',
  `pronunciationScore` int NOT NULL DEFAULT '0',
  `fluencyScore` int NOT NULL DEFAULT '0',
  `grammarScore` int NOT NULL DEFAULT '0',
  `vocabularyScore` int NOT NULL DEFAULT '0',
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`id`),
  UNIQUE KEY `REL_0c5517ed728b51853f62fcb8e2` (`userId`),
  CONSTRAINT `FK_0c5517ed728b51853f62fcb8e2f` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_performance`
--

LOCK TABLES `user_performance` WRITE;
/*!40000 ALTER TABLE `user_performance` DISABLE KEYS */;
INSERT INTO `user_performance` VALUES (1,'26ee8043-247c-479f-8fed-db36c3214c63',12.5,24,88,12,92,88,85,90,'2025-12-16 19:18:39.696810'),(3,'69392c2a-5a47-406c-ac8b-58ef176d8b53',0.0,0,0,0,0,0,0,0,'2025-12-18 04:04:16.041236'),(4,'9480cd87-1cd0-495e-9716-eb50aa713a37',0.0,0,0,0,0,0,0,0,'2025-12-18 04:14:17.801397'),(5,'a86dd6a8-a57c-4a26-af0f-e6b253bf1230',0.0,0,0,0,0,0,0,0,'2025-12-18 04:16:10.236456'),(9,'cf1a1154-959a-4dcb-90fb-bdf2c19fb834',0.0,0,0,0,0,0,0,0,'2025-12-18 23:48:41.923516');
/*!40000 ALTER TABLE `user_performance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_settings`
--

DROP TABLE IF EXISTS `user_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_settings` (
  `id` varchar(36) NOT NULL,
  `userId` varchar(255) NOT NULL,
  `emailNotifications` tinyint NOT NULL DEFAULT '1',
  `pushNotifications` tinyint NOT NULL DEFAULT '1',
  `practiceReminders` tinyint NOT NULL DEFAULT '1',
  `weeklyReports` tinyint NOT NULL DEFAULT '1',
  `achievementAlerts` tinyint NOT NULL DEFAULT '1',
  `messageNotifications` tinyint NOT NULL DEFAULT '1',
  `profileVisibility` varchar(255) NOT NULL DEFAULT 'public',
  `showProgress` tinyint NOT NULL DEFAULT '1',
  `showAchievements` tinyint NOT NULL DEFAULT '1',
  `allowDataCollection` tinyint NOT NULL DEFAULT '1',
  `sessionTimeout` varchar(255) NOT NULL DEFAULT '30',
  `loginAlerts` tinyint NOT NULL DEFAULT '1',
  `microphoneInput` varchar(255) NOT NULL DEFAULT 'default',
  `speakerOutput` varchar(255) NOT NULL DEFAULT 'default',
  `autoAdjustVolume` tinyint NOT NULL DEFAULT '1',
  `noiseCancellation` tinyint NOT NULL DEFAULT '1',
  `pronunciationFeedback` tinyint NOT NULL DEFAULT '1',
  `difficultyLevel` varchar(255) NOT NULL DEFAULT 'intermediate',
  `autoAdvance` tinyint NOT NULL DEFAULT '0',
  `dailyGoal` varchar(255) NOT NULL DEFAULT '30',
  `practiceReminder` varchar(255) NOT NULL DEFAULT '09:00',
  PRIMARY KEY (`id`),
  UNIQUE KEY `REL_986a2b6d3c05eb4091bb8066f7` (`userId`),
  CONSTRAINT `FK_986a2b6d3c05eb4091bb8066f78` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_settings`
--

LOCK TABLES `user_settings` WRITE;
/*!40000 ALTER TABLE `user_settings` DISABLE KEYS */;
INSERT INTO `user_settings` VALUES ('2f8b3497-c567-4d42-94fe-7c3bef3984f0','a86dd6a8-a57c-4a26-af0f-e6b253bf1230',1,1,1,1,1,1,'public',1,1,1,'30',1,'default','builtin',1,1,1,'intermediate',0,'30','09:00'),('87186009-f9da-4cb9-a1f5-278e81c7d951','cf1a1154-959a-4dcb-90fb-bdf2c19fb834',1,1,1,1,1,1,'public',1,1,1,'30',1,'default','default',1,1,1,'intermediate',0,'30','09:00');
/*!40000 ALTER TABLE `user_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_vocabulary`
--

DROP TABLE IF EXISTS `user_vocabulary`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_vocabulary` (
  `id` int NOT NULL AUTO_INCREMENT,
  `userId` varchar(255) NOT NULL,
  `word` varchar(255) NOT NULL,
  `status` enum('new','learning','mastered') NOT NULL DEFAULT 'new',
  `isFavorite` tinyint NOT NULL DEFAULT '0',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `translation` varchar(255) DEFAULT NULL,
  `pronunciation` varchar(255) DEFAULT NULL,
  `example` text,
  `category` varchar(255) DEFAULT NULL,
  `difficulty` enum('A1','A2','B1','B2','C1','C2') NOT NULL DEFAULT 'B1',
  `definition` text,
  PRIMARY KEY (`id`),
  KEY `FK_0843d204362fe53f4b054f1e64a` (`userId`),
  CONSTRAINT `FK_0843d204362fe53f4b054f1e64a` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=35 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_vocabulary`
--

LOCK TABLES `user_vocabulary` WRITE;
/*!40000 ALTER TABLE `user_vocabulary` DISABLE KEYS */;
INSERT INTO `user_vocabulary` VALUES (1,'26ee8043-247c-479f-8fed-db36c3214c63','Serendipity','mastered',1,'2025-12-16 19:18:39.716282',NULL,NULL,NULL,NULL,'B1',NULL),(2,'26ee8043-247c-479f-8fed-db36c3214c63','Ephemeral','learning',0,'2025-12-16 19:18:39.716282',NULL,NULL,NULL,NULL,'B1',NULL),(3,'26ee8043-247c-479f-8fed-db36c3214c63','Resilience','mastered',0,'2025-12-16 19:18:39.716282',NULL,NULL,NULL,NULL,'B1',NULL),(4,'26ee8043-247c-479f-8fed-db36c3214c63','Hypothesis','new',0,'2025-12-19 15:20:18.809342','Hipotez','/haɪˈpɒθ.ə.sɪs/','Scientists tested the hypothesis.','Academic','C1','An unproved theory'),(5,'26ee8043-247c-479f-8fed-db36c3214c63','Innovation','learning',1,'2025-12-19 15:20:18.809342','İnovasyon','/ˌɪn.əˈveɪ.ʃən/','Technological innovation is key.','Technology','B2','A new idea or method'),(6,'26ee8043-247c-479f-8fed-db36c3214c63','Groceries','mastered',0,'2025-12-19 15:20:18.809342','Market alışverişi','/ˈɡrəʊ.sər.iz/','I need to buy groceries.','Daily Life','A2','Food and other goods'),(7,'26ee8043-247c-479f-8fed-db36c3214c63','Negotiate','learning',1,'2025-12-19 15:20:18.809342','Müzakere etmek','/nəˈɡəʊ.ʃi.eɪt/','We need to negotiate a deal.','Business','B2','To have formal discussions'),(8,'69392c2a-5a47-406c-ac8b-58ef176d8b53','Hypothesis','new',0,'2025-12-19 15:20:18.809342','Hipotez','/haɪˈpɒθ.ə.sɪs/','Scientists tested the hypothesis.','Academic','C1','An unproved theory'),(9,'69392c2a-5a47-406c-ac8b-58ef176d8b53','Innovation','learning',1,'2025-12-19 15:20:18.809342','İnovasyon','/ˌɪn.əˈveɪ.ʃən/','Technological innovation is key.','Technology','B2','A new idea or method'),(10,'69392c2a-5a47-406c-ac8b-58ef176d8b53','Groceries','mastered',0,'2025-12-19 15:20:18.809342','Market alışverişi','/ˈɡrəʊ.sər.iz/','I need to buy groceries.','Daily Life','A2','Food and other goods'),(11,'69392c2a-5a47-406c-ac8b-58ef176d8b53','Negotiate','learning',1,'2025-12-19 15:20:18.809342','Müzakere etmek','/nəˈɡəʊ.ʃi.eɪt/','We need to negotiate a deal.','Business','B2','To have formal discussions'),(12,'9480cd87-1cd0-495e-9716-eb50aa713a37','Hypothesis','new',0,'2025-12-19 15:20:18.809342','Hipotez','/haɪˈpɒθ.ə.sɪs/','Scientists tested the hypothesis.','Academic','C1','An unproved theory'),(13,'9480cd87-1cd0-495e-9716-eb50aa713a37','Innovation','learning',1,'2025-12-19 15:20:18.809342','İnovasyon','/ˌɪn.əˈveɪ.ʃən/','Technological innovation is key.','Technology','B2','A new idea or method'),(14,'9480cd87-1cd0-495e-9716-eb50aa713a37','Groceries','mastered',0,'2025-12-19 15:20:18.809342','Market alışverişi','/ˈɡrəʊ.sər.iz/','I need to buy groceries.','Daily Life','A2','Food and other goods'),(15,'9480cd87-1cd0-495e-9716-eb50aa713a37','Negotiate','learning',1,'2025-12-19 15:20:18.809342','Müzakere etmek','/nəˈɡəʊ.ʃi.eɪt/','We need to negotiate a deal.','Business','B2','To have formal discussions'),(16,'a86dd6a8-a57c-4a26-af0f-e6b253bf1230','Hypothesis','new',0,'2025-12-19 15:20:18.809342','Hipotez','/haɪˈpɒθ.ə.sɪs/','Scientists tested the hypothesis.','Academic','C1','An unproved theory'),(17,'a86dd6a8-a57c-4a26-af0f-e6b253bf1230','Innovation','learning',1,'2025-12-19 15:20:18.809342','İnovasyon','/ˌɪn.əˈveɪ.ʃən/','Technological innovation is key.','Technology','B2','A new idea or method'),(18,'a86dd6a8-a57c-4a26-af0f-e6b253bf1230','Groceries','mastered',0,'2025-12-19 15:20:18.809342','Market alışverişi','/ˈɡrəʊ.sər.iz/','I need to buy groceries.','Daily Life','A2','Food and other goods'),(19,'a86dd6a8-a57c-4a26-af0f-e6b253bf1230','Negotiate','learning',1,'2025-12-19 15:20:18.809342','Müzakere etmek','/nəˈɡəʊ.ʃi.eɪt/','We need to negotiate a deal.','Business','B2','To have formal discussions'),(20,'cf1a1154-959a-4dcb-90fb-bdf2c19fb834','Hypothesis','new',0,'2025-12-19 15:20:18.809342','Hipotez','/haɪˈpɒθ.ə.sɪs/','Scientists tested the hypothesis.','Academic','C1','An unproved theory'),(21,'cf1a1154-959a-4dcb-90fb-bdf2c19fb834','Innovation','learning',0,'2025-12-19 15:20:18.809342','İnovasyon','/ˌɪn.əˈveɪ.ʃən/','Technological innovation is key.','Technology','B2','A new idea or method'),(22,'cf1a1154-959a-4dcb-90fb-bdf2c19fb834','Groceries','mastered',0,'2025-12-19 15:20:18.809342','Market alışverişi','/ˈɡrəʊ.sər.iz/','I need to buy groceries.','Daily Life','A2','Food and other goods'),(23,'cf1a1154-959a-4dcb-90fb-bdf2c19fb834','Negotiate','learning',1,'2025-12-19 15:20:18.809342','Müzakere etmek','/nəˈɡəʊ.ʃi.eɪt/','We need to negotiate a deal.','Business','B2','To have formal discussions');
/*!40000 ALTER TABLE `user_vocabulary` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` varchar(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `preferredLanguage` varchar(255) NOT NULL DEFAULT 'en',
  `createdAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updatedAt` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `has2FA` tinyint NOT NULL DEFAULT '0',
  `isActive` tinyint NOT NULL DEFAULT '1',
  `currentStreak` int NOT NULL DEFAULT '0',
  `longestStreak` int NOT NULL DEFAULT '0',
  `totalXP` int NOT NULL DEFAULT '0',
  `lastLoginDate` datetime DEFAULT NULL,
  `currentLevel` varchar(255) NOT NULL DEFAULT 'A1',
  `learningPurpose` varchar(255) NOT NULL DEFAULT 'General',
  `twoFactorCode` varchar(255) DEFAULT NULL,
  `twoFactorCodeExpires` datetime DEFAULT NULL,
  `emailVerified` tinyint NOT NULL DEFAULT '0',
  `emailVerificationCode` varchar(255) DEFAULT NULL,
  `emailVerificationCodeExpires` datetime DEFAULT NULL,
  `bio` text,
  `phone` varchar(255) DEFAULT NULL,
  `location` varchar(255) DEFAULT NULL,
  `avatarUrl` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `IDX_97672ac88f789774dd47f7c8be` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES ('26ee8043-247c-479f-8fed-db36c3214c63','ugur','deneme@gmail.com','$2b$10$VbcBUI4qNydk.7tCJhxWQuwuUIb3XWNdDWZ7hNNueOWUSl77BWenC','en','2025-12-15 23:57:21.431277','2025-12-18 03:57:48.000000',1,1,5,0,0,NULL,'A1','daily','575655','2025-12-18 04:07:48',0,NULL,NULL,NULL,NULL,NULL,NULL),('69392c2a-5a47-406c-ac8b-58ef176d8b53','toyran','deneme2@gmail.com','$2b$10$.nRot5o3chN5LomVhX3Ci.uJFefTAgN9uSZ2tJI3lqp9XINIKESDO','en','2025-12-18 04:04:16.027005','2025-12-18 04:04:16.027005',1,1,0,0,0,NULL,'A1','General',NULL,NULL,0,NULL,NULL,NULL,NULL,NULL,NULL),('9480cd87-1cd0-495e-9716-eb50aa713a37','Taha Uğur Toyran','deneme3@gmail.com','$2b$10$DKgrfRd389TO6CKc/.RkluzW/zp0drqee1DlQYjIbRuB8VwUnp84m','en','2025-12-18 04:14:17.788264','2025-12-18 04:14:17.788264',1,1,0,0,0,NULL,'A1','General',NULL,NULL,0,'661716','2025-12-18 04:29:18',NULL,NULL,NULL,NULL),('a86dd6a8-a57c-4a26-af0f-e6b253bf1230','Taha Uğur Toyran','tahaugurtoyran5@gmail.com','$2b$10$.yg7Rw9QkarncZ4lepDblunQE1BvnvGJqMB56MI8xOCCBlQzdwvMS','en','2025-12-18 04:16:10.216748','2025-12-18 04:28:57.000000',1,1,0,0,0,NULL,'B2','General','','1970-01-01 02:00:00',1,'','1970-01-01 02:00:00',NULL,NULL,NULL,NULL),('cf1a1154-959a-4dcb-90fb-bdf2c19fb834','ceren ','yukselceven@gmail.com','$2b$10$81cY7c81oQ3zqRxfRp2rROxB6vLhQihbS7n45pYWOCyw/hquuBWJu','en','2025-12-18 23:48:41.907609','2025-12-19 15:13:23.000000',1,1,0,0,0,NULL,'C2','interview','','1970-01-01 02:00:00',1,'','1970-01-01 02:00:00',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `words`
--

DROP TABLE IF EXISTS `words`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `words` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int DEFAULT '1',
  `english` varchar(255) NOT NULL,
  `turkish` varchar(255) NOT NULL,
  `pronunciation` varchar(255) DEFAULT NULL,
  `definition` text,
  `example_sentence` text,
  `category` varchar(50) DEFAULT 'General',
  `difficulty` varchar(10) DEFAULT 'B1',
  `is_favorite` tinyint(1) DEFAULT '0',
  `status` enum('new','learning','mastered') DEFAULT 'new',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `words`
--

LOCK TABLES `words` WRITE;
/*!40000 ALTER TABLE `words` DISABLE KEYS */;
/*!40000 ALTER TABLE `words` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-12-19 15:27:46
