package com.service_service.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.service_service.dto.ServiceBookingCountDTO;
import com.service_service.dto.ServiceSearchSuggestionDTO;
import com.service_service.repository.ServiceRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ServiceSearchReadService {

    private static final int QUERY_BATCH_SIZE = 500;

    private final ServiceRepository serviceRepository;

    // =========================================================
    // LẤY DỮ LIỆU GỢI Ý TÌM KIẾM
    // =========================================================

    @Transactional(readOnly = true)
    public List<ServiceSearchSuggestionDTO> getSuggestionSources() {

        return serviceRepository
                .findSearchSuggestionSources();
    }

    // =========================================================
    // LẤY LƯỢT ĐẶT THEO DANH SÁCH SERVICE ID
    // =========================================================

    @Transactional(readOnly = true)
    public List<ServiceBookingCountDTO> getBookingCounts(
            List<Long> serviceIds
    ) {

        if (serviceIds == null || serviceIds.isEmpty()) {

            return List.of();
        }

        List<Long> validIds =
                serviceIds.stream()

                        .filter(Objects::nonNull)

                        .distinct()

                        .toList();

        if (validIds.isEmpty()) {

            return List.of();
        }

        List<ServiceBookingCountDTO> results =
                new ArrayList<>();

        // Chia truy vấn thành các batch để tránh
        // câu lệnh SQL IN quá lớn.

        for (
                int start = 0;
                start < validIds.size();
                start += QUERY_BATCH_SIZE
        ) {

            int end = Math.min(
                    start + QUERY_BATCH_SIZE,
                    validIds.size()
            );

            List<Long> batchIds =
                    validIds.subList(
                            start,
                            end
                    );

            results.addAll(

                    serviceRepository
                            .findBookingCountsByServiceIds(
                                    batchIds
                            )
            );
        }

        return results;
    }
}