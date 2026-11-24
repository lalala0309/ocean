-- ============================================================
-- DATABASE: moderation_db
-- Mục đích:
-- Chỉ tạo cấu trúc database cho moderation-service.
-- KHÔNG import dữ liệu cũ.
-- ============================================================

CREATE DATABASE IF NOT EXISTS moderation_db
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE moderation_db;


-- ============================================================
-- TABLE: moderation_logs
-- ============================================================
CREATE TABLE moderation_logs (
    log_id BIGINT NOT NULL AUTO_INCREMENT,

    -- Nguồn cần moderation
    source_type ENUM('CHAT', 'REVIEW', 'IMAGE') NOT NULL,

    -- ID của nguồn tương ứng:
    -- roomId / reviewId / image sourceId...
    source_id BIGINT NOT NULL,

    -- User thực hiện nội dung
    user_id BIGINT NOT NULL,

    -- Loại nội dung được scan
    content_type ENUM('TEXT', 'IMAGE', 'VIDEO') NOT NULL,

    -- Trạng thái xử lý moderation
    status ENUM('PENDING', 'PROCESSED', 'FAILED')
        DEFAULT 'PENDING',

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    processed_at DATETIME DEFAULT NULL,

    PRIMARY KEY (log_id),

    KEY idx_source (source_type, source_id),

    KEY idx_user (user_id)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE: text_scan_results
-- ============================================================
CREATE TABLE text_scan_results (
    result_id BIGINT NOT NULL AUTO_INCREMENT,

    -- Liên kết tới moderation_logs
    log_id BIGINT NOT NULL,

    -- Kết quả tổng thể của AI
    is_safe TINYINT(1) DEFAULT 1,

    -- Các điểm text moderation
    toxicity_score DECIMAL(5,2) DEFAULT 0.00,
    spam_score DECIMAL(5,2) DEFAULT 0.00,
    hate_speech_score DECIMAL(5,2) DEFAULT 0.00,

    -- Ngôn ngữ AI phát hiện
    detected_language VARCHAR(50) DEFAULT NULL,

    -- Lý do / model result
    reason TEXT,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (result_id),

    KEY idx_log (log_id),

    KEY idx_safe (is_safe),

    CONSTRAINT fk_text_log
        FOREIGN KEY (log_id)
        REFERENCES moderation_logs(log_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE: image_scan_results
-- ============================================================
CREATE TABLE image_scan_results (
    result_id BIGINT NOT NULL AUTO_INCREMENT,

    -- Liên kết tới moderation_logs
    log_id BIGINT NOT NULL,

    -- Kết quả tổng thể của ảnh
    is_safe TINYINT(1) DEFAULT 1,

    -- Các điểm AI image moderation
    violence_score DECIMAL(5,2) DEFAULT 0.00,
    gore_score DECIMAL(5,2) DEFAULT 0.00,
    adult_content_score DECIMAL(5,2) DEFAULT 0.00,

    -- Có phát hiện nudity hay không
    nudity_detected TINYINT(1) DEFAULT 0,

    -- Dữ liệu object/model detection
    object_detected TEXT,

    -- Confidence tổng thể
    confidence_score DECIMAL(5,2) DEFAULT NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    -- Các score chi tiết bổ sung
    blood_score DECIMAL(5,2) DEFAULT NULL,
    dead_body_score DECIMAL(5,2) DEFAULT NULL,
    horror_score DECIMAL(5,2) DEFAULT NULL,
    weapon_score DECIMAL(5,2) DEFAULT NULL,

    PRIMARY KEY (result_id),

    KEY idx_log (log_id),

    KEY idx_safe (is_safe),

    CONSTRAINT fk_image_log
        FOREIGN KEY (log_id)
        REFERENCES moderation_logs(log_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- TABLE: blocked_contents
-- ============================================================
CREATE TABLE blocked_contents (
    block_id BIGINT NOT NULL AUTO_INCREMENT,

    -- Nguồn bị block
    source_type ENUM('CHAT', 'REVIEW', 'IMAGE') NOT NULL,

    -- ID của nguồn bị block
    source_id BIGINT NOT NULL,

    -- User tạo nội dung vi phạm
    user_id BIGINT NOT NULL,

    -- Lý do bị block
    reason TEXT,

    -- Mức độ block
    block_level ENUM('SOFT', 'HARD')
        DEFAULT 'SOFT',

    -- Hành động xử lý
    action_taken ENUM('HIDE', 'DELETE', 'BAN_USER')
        DEFAULT 'HIDE',

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (block_id),

    KEY idx_source (source_type, source_id),

    KEY idx_user (user_id)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;
