USE chat_db;

-- ============================================================
-- CHAT SERVICE - DATABASE PERFORMANCE OPTIMIZATION
-- ============================================================

-- 1. Tối ưu truy vấn danh sách phòng chat của người dùng
ALTER TABLE chat_room_members
    ADD INDEX idx_member_user_active_room (
        user_id,
        is_active,
        room_id
    );

-- 2. Tối ưu truy vấn phòng chat theo nhà cung cấp
ALTER TABLE chat_rooms
    ADD INDEX idx_room_provider_status_last (
        provider_id,
        status,
        last_message_at
    );

-- 3. Tối ưu truy vấn và phân trang tin nhắn
ALTER TABLE messages
    ADD INDEX idx_message_room_deleted_created (
        room_id,
        is_deleted,
        created_at
    );

-- 4. Tối ưu truy vấn trạng thái đã đọc theo người dùng
ALTER TABLE message_reads
    ADD INDEX idx_message_reads_user (
        user_id
    );

-- ============================================================
-- KIỂM TRA INDEX SAU KHI CẬP NHẬT
-- ============================================================

SELECT
    TABLE_NAME,
    INDEX_NAME,
    NON_UNIQUE,
    GROUP_CONCAT(
        COLUMN_NAME
        ORDER BY SEQ_IN_INDEX
        SEPARATOR ', '
    ) AS INDEX_COLUMNS
FROM information_schema.STATISTICS
WHERE TABLE_SCHEMA = 'chat_db'
GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE
ORDER BY TABLE_NAME, INDEX_NAME;
