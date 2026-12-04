USE payment_db;

-- ĐỀ XUẤT - CHƯA CHẠY TRÊN MÔI TRƯỜNG CHUNG, CHỜ PHÊ DUYỆT. Chỉ index non-unique.
-- Trước khi chạy: kiểm tra tên DB (payment_db) và tên bảng bằng SHOW TABLES.

-- payments: PaymentExpireScheduler (mỗi 60s)
-- findByPaymentMethodAndStatusAndExpiredAtLessThanEqual
CREATE INDEX idx_payments_method_status_expired
ON payments (payment_method, status, expired_at);

-- payments: PaymentBookingSyncScheduler (mỗi 5s)
-- findPendingBookingSyncAfterId
CREATE INDEX idx_payments_sync_method_status_id
ON payments (booking_sync_pending, payment_method, status, payment_id);

-- payments: findByBankTransactionId, existsByBankTransactionId (webhook)
CREATE INDEX idx_payments_bank_txn
ON payments (bank_transaction_id);

-- ocean_wallet_transaction: schedulers nạp tiền (60s) và đối soát rút tiền (5s)
-- findByTransactionTypeAndStatusAndCreatedAtBefore
CREATE INDEX idx_owt_type_status_created
ON ocean_wallet_transaction (transaction_type, status, created_at);

-- ocean_wallet_transaction: lịch sử ví
-- findByWalletIdOrderByCreatedAtDesc (phân trang)
CREATE INDEX idx_owt_wallet_created
ON ocean_wallet_transaction (wallet_id, created_at);

-- provider_payouts: thu nhập provider theo kỳ
-- findByProviderIdAndPeriod, sum...InPeriod
CREATE INDEX idx_pp_provider_status_created
ON provider_payouts (provider_id, status, created_at);

-- provider_payouts: doanh thu admin
-- findRevenueRows
CREATE INDEX idx_pp_status_completed
ON provider_payouts (status, completed_at);

-- KIỂM TRA SAU KHI TẠO:
-- SHOW INDEX FROM payments;
-- SHOW INDEX FROM ocean_wallet_transaction;
-- SHOW INDEX FROM provider_payouts;
-- EXPLAIN SELECT * FROM payments
--   WHERE payment_method='SEPAY' AND status='PENDING' AND expired_at <= NOW();
-- EXPLAIN SELECT * FROM ocean_wallet_transaction
--   WHERE transaction_type='WITHDRAW' AND status='PENDING' AND created_at < NOW();

-- ROLLBACK (bỏ comment để chạy nếu cần hoàn tác):
-- DROP INDEX idx_payments_method_status_expired ON payments;
-- DROP INDEX idx_payments_sync_method_status_id ON payments;
-- DROP INDEX idx_payments_bank_txn ON payments;
-- DROP INDEX idx_owt_type_status_created ON ocean_wallet_transaction;
-- DROP INDEX idx_owt_wallet_created ON ocean_wallet_transaction;
-- DROP INDEX idx_pp_provider_status_created ON provider_payouts;
-- DROP INDEX idx_pp_status_completed ON provider_payouts;