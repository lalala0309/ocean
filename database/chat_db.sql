CREATE DATABASE IF NOT EXISTS chat_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE chat_db;


SET FOREIGN_KEY_CHECKS = 0;


-- ============================================================
-- CHAT ROOMS
-- ============================================================

DROP TABLE IF EXISTS chat_rooms;

CREATE TABLE chat_rooms (
    room_id BIGINT NOT NULL AUTO_INCREMENT,

    room_key VARCHAR(255) COLLATE utf8mb4_unicode_ci NOT NULL,

    room_type ENUM(
        'INTERNAL_STORE',
        'STORE_CUSTOMER',
        'OWNER_STAFF',
        'BOOKING_STAFF_CUSTOMER'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,

    provider_id BIGINT NOT NULL,

    owner_user_id BIGINT DEFAULT NULL,
    customer_id BIGINT DEFAULT NULL,
    employee_id BIGINT DEFAULT NULL,
    staff_user_id BIGINT DEFAULT NULL,
    booking_id BIGINT DEFAULT NULL,

    room_name VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    status ENUM(
        'ACTIVE',
        'LOCKED',
        'BLOCKED',
        'CLOSED'
    ) COLLATE utf8mb4_unicode_ci
      DEFAULT 'ACTIVE',

    locked_reason VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    updated_at DATETIME
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    last_message_at DATETIME DEFAULT NULL,

    PRIMARY KEY (room_id),

    UNIQUE KEY uk_room_key (room_key),

    KEY idx_provider (provider_id),
    KEY idx_customer (customer_id),
    KEY idx_staff_user (staff_user_id),
    KEY idx_booking (booking_id),
    KEY idx_room_type (room_type),
    KEY idx_status (status)
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- CHAT ROOM MEMBERS
-- ============================================================

DROP TABLE IF EXISTS chat_room_members;

CREATE TABLE chat_room_members (
    member_id BIGINT NOT NULL AUTO_INCREMENT,

    room_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    member_role ENUM(
        'OWNER',
        'STAFF',
        'CUSTOMER',
        'SYSTEM'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,

    display_name VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    avatar_url VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    provider_id BIGINT DEFAULT NULL,
    employee_id BIGINT DEFAULT NULL,

    is_active TINYINT(1) DEFAULT 1,

    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    left_at DATETIME DEFAULT NULL,

    PRIMARY KEY (member_id),

    UNIQUE KEY uk_room_user (room_id, user_id),

    KEY idx_user (user_id),
    KEY idx_room (room_id),

    CONSTRAINT fk_member_room
        FOREIGN KEY (room_id)
        REFERENCES chat_rooms (room_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- MESSAGES
-- ============================================================

DROP TABLE IF EXISTS messages;

CREATE TABLE messages (
    message_id BIGINT NOT NULL AUTO_INCREMENT,

    room_id BIGINT NOT NULL,

    sender_id BIGINT NOT NULL,

    sender_role ENUM(
        'OWNER',
        'STAFF',
        'CUSTOMER',
        'SYSTEM'
    ) COLLATE utf8mb4_unicode_ci NOT NULL,

    message_type ENUM(
        'TEXT',
        'IMAGE',
        'SYSTEM'
    ) COLLATE utf8mb4_unicode_ci
      DEFAULT 'TEXT',

    content TEXT
        COLLATE utf8mb4_unicode_ci,

    moderation_status ENUM(
        'PENDING',
        'APPROVED',
        'BLOCKED',
        'FLAGGED'
    ) COLLATE utf8mb4_unicode_ci
      DEFAULT 'APPROVED',

    is_deleted TINYINT(1) DEFAULT 0,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    reply_to_message_id BIGINT DEFAULT NULL,

    PRIMARY KEY (message_id),

    KEY idx_room_created (room_id, created_at),
    KEY idx_sender (sender_id),
    KEY idx_reply_to_message (reply_to_message_id),

    CONSTRAINT fk_message_room
        FOREIGN KEY (room_id)
        REFERENCES chat_rooms (room_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_message_reply
        FOREIGN KEY (reply_to_message_id)
        REFERENCES messages (message_id)
        ON DELETE SET NULL
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- MESSAGE ATTACHMENTS
-- ============================================================

DROP TABLE IF EXISTS message_attachments;

CREATE TABLE message_attachments (
    attachment_id BIGINT NOT NULL AUTO_INCREMENT,

    message_id BIGINT NOT NULL,

    file_url VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        NOT NULL,

    file_type VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    file_name VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    file_size BIGINT DEFAULT NULL,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (attachment_id),

    KEY idx_message (message_id),

    CONSTRAINT fk_attachment_message
        FOREIGN KEY (message_id)
        REFERENCES messages (message_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- MESSAGE READS
-- ============================================================

DROP TABLE IF EXISTS message_reads;

CREATE TABLE message_reads (
    message_id BIGINT NOT NULL,

    user_id BIGINT NOT NULL,

    read_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (message_id, user_id),

    CONSTRAINT fk_read_message
        FOREIGN KEY (message_id)
        REFERENCES messages (message_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- ============================================================
-- CHAT VIOLATIONS
-- ============================================================

DROP TABLE IF EXISTS chat_violations;

CREATE TABLE chat_violations (
    violation_id BIGINT NOT NULL AUTO_INCREMENT,

    message_id BIGINT NOT NULL,

    violation_type VARCHAR(255)
        COLLATE utf8mb4_unicode_ci
        DEFAULT NULL,

    ai_score DECIMAL(38,2)
        DEFAULT NULL,

    reason TEXT
        COLLATE utf8mb4_unicode_ci,

    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (violation_id),

    KEY idx_message (message_id),

    CONSTRAINT fk_violation_message
        FOREIGN KEY (message_id)
        REFERENCES messages (message_id)
        ON DELETE CASCADE
)
ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


SET FOREIGN_KEY_CHECKS = 1;
