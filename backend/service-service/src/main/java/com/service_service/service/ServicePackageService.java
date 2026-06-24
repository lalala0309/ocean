package com.service_service.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

import com.service_service.dto.ServiceMinPriceDTO;
import com.service_service.dto.ServicePackageRequestDTO;
import com.service_service.dto.ServicePackageResponseDTO;
import com.service_service.entity.Service;
import com.service_service.entity.ServicePackage;
import com.service_service.repository.ServicePackageRepository;
import com.service_service.repository.ServiceRepository;

import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;

@org.springframework.stereotype.Service
@RequiredArgsConstructor
public class ServicePackageService {

    private final ServicePackageRepository packageRepository;
    private final ServiceRepository serviceRepository;

    public List<ServicePackageResponseDTO> getByServiceId(Long serviceId) {
        return packageRepository.findByService_ServiceIdOrderByCreatedAtAsc(serviceId)
                .stream().map(this::toDTO).collect(Collectors.toList());
    }

    public ServicePackageResponseDTO getById(Long packageId) {
        return toDTO(findOrThrow(packageId));
    }

    @Transactional
    public ServicePackageResponseDTO create(ServicePackageRequestDTO req) {
        Service service = serviceRepository.findById(req.getServiceId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy dịch vụ"));

        ServicePackage pkg = ServicePackage.builder()
                .service(service)
                .providerId(service.getCategory() != null
                        ? service.getCategory().getCategoryId()
                        : null)
                .name(req.getName())
                .description(req.getDescription())
                .basePrice(req.getBasePrice())
                .durationMinutes(req.getDurationMinutes())
                .unit(req.getUnit())
                .isActive(req.getIsActive() != null ? req.getIsActive() : true)
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        return toDTO(packageRepository.save(pkg));
    }

    @Transactional
    public ServicePackageResponseDTO update(Long packageId, ServicePackageRequestDTO req) {
        ServicePackage pkg = findOrThrow(packageId);

        if (req.getName() != null)
            pkg.setName(req.getName());
        if (req.getDescription() != null)
            pkg.setDescription(req.getDescription());
        if (req.getBasePrice() != null)
            pkg.setBasePrice(req.getBasePrice());
        if (req.getDurationMinutes() != null)
            pkg.setDurationMinutes(req.getDurationMinutes());
        if (req.getUnit() != null)
            pkg.setUnit(req.getUnit());
        if (req.getIsActive() != null)
            pkg.setIsActive(req.getIsActive());
        pkg.setUpdatedAt(LocalDateTime.now());

        return toDTO(packageRepository.save(pkg));
    }

    @Transactional
    public void delete(Long packageId) {
        if (!packageRepository.existsById(packageId))
            throw new RuntimeException("Không tìm thấy gói dịch vụ");
        packageRepository.deleteById(packageId);
    }

    private ServicePackage findOrThrow(Long id) {
        return packageRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy gói dịch vụ"));
    }

    private ServicePackageResponseDTO toDTO(ServicePackage p) {
        return ServicePackageResponseDTO.builder()
                .packageId(p.getPackageId())
                .serviceId(p.getService() != null ? p.getService().getServiceId() : null)
                .serviceName(p.getService() != null ? p.getService().getName() : null)
                .name(p.getName())
                .description(p.getDescription())
                .basePrice(p.getBasePrice())
                .durationMinutes(p.getDurationMinutes())
                .unit(p.getUnit())
                .isActive(p.getIsActive())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    public List<ServiceMinPriceDTO> getMinPriceByServiceIds(List<Long> serviceIds) {
        if (serviceIds == null || serviceIds.isEmpty()) {
            return List.of();
        }

        return packageRepository.findMinPriceByServiceIds(serviceIds);
    }
}
