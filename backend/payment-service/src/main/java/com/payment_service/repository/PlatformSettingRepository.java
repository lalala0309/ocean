package com.payment_service.repository;

import com.payment_service.entity.PlatformSetting;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface PlatformSettingRepository
        extends JpaRepository<PlatformSetting, String> {
}