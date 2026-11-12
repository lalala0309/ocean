
package com.service_service.service;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.service_service.dto.MapPackageSearchDTO;
import com.service_service.repository.ServicePackageRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class MapPackageKeywordSearchService {

    private final ServicePackageRepository packageRepository;

    private static final int MAX_KEYWORD_LENGTH = 100;
    private static final int MAX_SEARCH_TERMS = 6;

    @Transactional(readOnly = true)
    public List<MapPackageSearchDTO> search(
            Long serviceCategoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            String keyword
    ) {
        String normalizedKeyword = keyword == null
                ? ""
                : keyword.trim().replaceAll("\\s+", " ");

        // Giữ tương thích với tìm kiếm theo danh mục cũ
        if (normalizedKeyword.isEmpty()) {
            return packageRepository.findPackagesForMapSearch(
                    serviceCategoryId,
                    minPrice,
                    maxPrice,
                    null
            );
        }

        if (normalizedKeyword.length() > MAX_KEYWORD_LENGTH) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Từ khóa tìm kiếm quá dài."
            );
        }

        List<String> terms = Arrays.stream(
                        normalizedKeyword.toLowerCase(
                                Locale.ROOT
                        ).split(" ")
                )
                .filter(term -> !term.isBlank())
                .distinct()
                .toList();

        if (terms.size() > MAX_SEARCH_TERMS) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng nhập tối đa 6 từ tìm kiếm."
            );
        }

        List<MapPackageSearchDTO> matchedPackages = null;

        // AND giữa các từ: mỗi gói phải khớp tất cả từ
        for (String term : terms) {

            List<MapPackageSearchDTO> currentMatches =
                    packageRepository.findPackagesForMapSearch(
                            serviceCategoryId,
                            minPrice,
                            maxPrice,
                            term
                    );

            if (currentMatches == null || currentMatches.isEmpty()) {
                return List.of();
            }

            if (matchedPackages == null) {
                matchedPackages = currentMatches;
                continue;
            }

            Set<Long> currentPackageIds = new HashSet<>();

            for (MapPackageSearchDTO pkg : currentMatches) {
                if (pkg.getPackageId() != null) {
                    currentPackageIds.add(pkg.getPackageId());
                }
            }

            matchedPackages = matchedPackages.stream()
                    .filter(pkg ->
                            pkg.getPackageId() != null
                            && currentPackageIds.contains(
                                    pkg.getPackageId()
                            )
                    )
                    .toList();

            if (matchedPackages.isEmpty()) {
                return List.of();
            }
        }

        if (matchedPackages == null) {
            return List.of();
        }

        // Ưu tiên tên dịch vụ/gói khớp nguyên cụm
        final String phrase = normalizedKeyword.toLowerCase(
                Locale.ROOT
        );

        return matchedPackages.stream()
                .sorted(
                        Comparator.comparingInt(
                                (MapPackageSearchDTO pkg) ->
                                        relevanceScore(pkg, phrase)
                        ).reversed()
                )
                .toList();
    }

    private int relevanceScore(
            MapPackageSearchDTO pkg,
            String keyword
    ) {
        String serviceName = normalize(pkg.getServiceName());
        String packageName = normalize(pkg.getPackageName());

        if (serviceName.equals(keyword)) {
            return 100;
        }

        if (serviceName.contains(keyword)) {
            return 80;
        }

        if (packageName.equals(keyword)) {
            return 70;
        }

        if (packageName.contains(keyword)) {
            return 60;
        }

        // Khớp các từ nhưng không liền nhau,
        // hoặc khớp qua danh mục
        return 20;
    }

    private String normalize(String text) {
        return text == null
                ? ""
                : text.trim().toLowerCase(Locale.ROOT);
    }
}
