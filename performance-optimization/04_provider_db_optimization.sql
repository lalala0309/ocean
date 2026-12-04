USE provider_db;

-- ĐỀ XUẤT - CHƯA CHẠY, CHỜ PHÊ DUYỆT. Chỉ index non-unique.

-- provider_profiles: findByUserId
CREATE INDEX idx_pp_user ON provider_profiles (user_id);

-- provider_profiles: findByStatus, countByStatus,
-- findByServiceCategoryIdAndStatus, findByStatusAndServiceCategoryId
CREATE INDEX idx_pp_status_category ON provider_profiles (status, service_category_id);

-- provider_profiles: existsByShopName, existsByShopNameAndStatusIn
CREATE INDEX idx_pp_shop_status ON provider_profiles (shop_name, status);

-- provider_addresses: findByProvider_ProfileIdAndIsPrimaryTrue, findProviderSearchItemsByIds
CREATE INDEX idx_pa_provider_primary ON provider_addresses (provider_id, is_primary);

-- provider_addresses: findProviderIdsByLocation, searchProvidersByLocation
CREATE INDEX idx_pa_location_primary_provider
ON provider_addresses (province_code, commune_code, is_primary, provider_id);

-- provider_employees: findMyActiveEmployeeWithProvider
CREATE INDEX idx_pe_user_active_status
ON provider_employees (user_id, is_active, work_status);

-- employee_leave_requests: isEmployeeCurrentlyOff, findCurrentlyOffEmployeeIds,
-- existsOverlappingLeaveRequest, existsApprovedLeaveOverlap
CREATE INDEX idx_elr_employee_status_period
ON employee_leave_requests (employee_id, status, start_datetime, end_datetime);

-- ROLLBACK:
-- DROP INDEX idx_pp_user ON provider_profiles;
-- DROP INDEX idx_pp_status_category ON provider_profiles;
-- DROP INDEX idx_pp_shop_status ON provider_profiles;
-- DROP INDEX idx_pa_provider_primary ON provider_addresses;
-- DROP INDEX idx_pa_location_primary_provider ON provider_addresses;
-- DROP INDEX idx_pe_user_active_status ON provider_employees;
-- DROP INDEX idx_elr_employee_status_period ON employee_leave_requests;