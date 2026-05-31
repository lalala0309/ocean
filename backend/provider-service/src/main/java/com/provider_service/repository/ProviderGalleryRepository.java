package com.provider_service.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import com.provider_service.entity.ProviderGallery;
import org.springframework.stereotype.Repository;

@Repository
public interface ProviderGalleryRepository
        extends JpaRepository<ProviderGallery, Long> {
}