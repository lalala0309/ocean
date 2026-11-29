USE moderation_db;

-- ============================================================
-- OCEAN DATABASE OPTIMIZATION V2.0
-- DB01 - Index Optimization
-- DB02 - Composite Index
-- DB07 - Server-side Pagination
-- DB08 - Keyset Pagination
--
-- Chỉ thực thi index đã được xác nhận và phê duyệt.
-- Không thay đổi bảng, cột, khóa hoặc quan hệ.
-- ============================================================


-- ============================================================
-- TABLE: moderation_logs
-- ============================================================

-- Lịch sử kiểm duyệt theo nguồn nội dung và thời gian.
CREATE INDEX idx_ml_source_created
ON moderation_logs (
    source_type,
    source_id,
    created_at
);


-- Lịch sử kiểm duyệt theo người dùng và thời gian.
CREATE INDEX idx_ml_user_created
ON moderation_logs (
    user_id,
    created_at
);


-- Truy vấn các log theo trạng thái và thời gian.
-- Chỉ cần nếu Service thực sự sử dụng truy vấn này.
CREATE INDEX idx_ml_status_created
ON moderation_logs (
    status,
    created_at
);


-- ============================================================
-- TABLE: blocked_contents
-- ============================================================

-- Lịch sử nội dung vi phạm theo nguồn.
CREATE INDEX idx_bc_source_created
ON blocked_contents (
    source_type,
    source_id,
    created_at
);


-- Lịch sử vi phạm của người dùng.
CREATE INDEX idx_bc_user_created
ON blocked_contents (
    user_id,
    created_at
);
