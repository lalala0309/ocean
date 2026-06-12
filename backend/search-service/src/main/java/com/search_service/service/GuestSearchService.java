package com.search_service.service;

import java.text.Normalizer;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.search_service.client.ProviderSearchClient;
import com.search_service.client.ServiceSearchClient;
import com.search_service.dto.GuestSearchResultDTO;
import com.search_service.dto.ProviderPublicSearchDTO;
import com.search_service.dto.PublicCategorySearchDTO;
import com.search_service.dto.PublicPackageSearchDTO;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GuestSearchService {

    private final ProviderSearchClient providerSearchClient;
    private final ServiceSearchClient serviceSearchClient;

    public List<GuestSearchResultDTO> search(String keyword, Long serviceCategoryId) {
        String cleanKeyword = normalize(keyword);

        List<ProviderPublicSearchDTO> providers =
                providerSearchClient.getActiveProviders(serviceCategoryId);

        List<PublicCategorySearchDTO> categories =
                serviceSearchClient.getActiveCategories();

        List<PublicPackageSearchDTO> packages =
                serviceSearchClient.getActivePackages();

        Map<Long, String> categoryNameMap = categories.stream()
                .collect(Collectors.toMap(
                        PublicCategorySearchDTO::getCategoryId,
                        PublicCategorySearchDTO::getName,
                        (oldValue, newValue) -> oldValue
                ));

        return providers.stream()
                .map(provider -> {
                    boolean shopMatched = providerMatches(provider, categoryNameMap, cleanKeyword);

                    List<PublicPackageSearchDTO> providerPackages = packages.stream()
                            .filter(pkg -> isPackageBelongToProvider(pkg, provider))
                            .toList();

                        List<PublicPackageSearchDTO> matchedPackages;

                        if (cleanKeyword.isBlank()) {
                        matchedPackages = providerPackages.stream()
                                .limit(3)
                                .toList();
                        } else if (shopMatched) {
                        matchedPackages = providerPackages.stream()
                                .limit(3)
                                .toList();
                        } else {
                        matchedPackages = providerPackages.stream()
                                .filter(pkg -> packageMatches(pkg, cleanKeyword))
                                .toList();
                        }

                    return GuestSearchResultDTO.builder()
                            .profileId(provider.getProfileId())
                            .userId(provider.getUserId())
                            .shopName(provider.getShopName())
                            .description(provider.getDescription())
                            .avatarUrl(provider.getAvatarUrl())
                            .coverUrl(provider.getCoverUrl())
                            .phone(provider.getPhone())
                            .isOpen(provider.getIsOpen())
                            .ratingAvg(provider.getRatingAvg())
                            .ratingCount(provider.getRatingCount())
                            .serviceCategoryId(provider.getServiceCategoryId())
                            .serviceCategoryName(categoryNameMap.get(provider.getServiceCategoryId()))
                            .matchedPackages(matchedPackages)
                            .build();
                })
                .filter(result -> {
                    if (cleanKeyword.isBlank()) {
                        return true;
                    }

                    boolean shopMatched =
                            textMatches(result.getShopName(), cleanKeyword)
                                    || textMatches(result.getDescription(), cleanKeyword)
                                    || textMatches(result.getServiceCategoryName(), cleanKeyword);

                    boolean packageMatched =
                            result.getMatchedPackages() != null
                                    && !result.getMatchedPackages().isEmpty();

                    return shopMatched || packageMatched;
                })
                .toList();
    }

    private boolean providerMatches(
            ProviderPublicSearchDTO provider,
            Map<Long, String> categoryNameMap,
            String keyword) {

        if (keyword.isBlank()) {
            return true;
        }

        return textMatches(provider.getShopName(), keyword)
                || textMatches(provider.getDescription(), keyword)
                || textMatches(categoryNameMap.get(provider.getServiceCategoryId()), keyword);
    }

    private boolean isPackageBelongToProvider(
            PublicPackageSearchDTO pkg,
            ProviderPublicSearchDTO provider) {

        Long profileId = provider.getProfileId();

        if (profileId == null) {
            return false;
        }

        if (pkg.getCategoryProviderId() != null
                && pkg.getCategoryProviderId().equals(profileId)) {
            return true;
        }

        return pkg.getProviderId() != null
                && pkg.getProviderId().equals(profileId);
    }

    private boolean packageMatches(PublicPackageSearchDTO pkg, String keyword) {
        return textMatches(pkg.getName(), keyword)
                || textMatches(pkg.getDescription(), keyword)
                || textMatches(pkg.getServiceName(), keyword)
                || textMatches(pkg.getCategoryName(), keyword)
                || textMatches(pkg.getParentCategoryName(), keyword);
    }

    private boolean textMatches(String source, String keyword) {
        String normalizedSource = normalize(source);

        if (normalizedSource.isBlank() || keyword.isBlank()) {
            return false;
        }

        if (normalizedSource.contains(keyword)) {
            return true;
        }

        String[] sourceWords = normalizedSource.split("\\s+");
        String[] keywordWords = keyword.split("\\s+");

        for (String keywordWord : keywordWords) {
            if (keywordWord.length() <= 1) {
                continue;
            }

            boolean wordMatched = false;

            for (String sourceWord : sourceWords) {
                if (sourceWord.contains(keywordWord)
                        || keywordWord.contains(sourceWord)
                        || isSimilar(sourceWord, keywordWord)) {
                    wordMatched = true;
                    break;
                }
            }

            if (!wordMatched) {
                return false;
            }
        }

        return true;
    }

    private boolean isSimilar(String source, String keyword) {
        int distance = levenshteinDistance(source, keyword);
        int maxLength = Math.max(source.length(), keyword.length());

        if (maxLength <= 4) {
            return distance <= 1;
        }

        if (maxLength <= 8) {
            return distance <= 2;
        }

        return distance <= 3;
    }

    private int levenshteinDistance(String a, String b) {
        int[][] dp = new int[a.length() + 1][b.length() + 1];

        for (int i = 0; i <= a.length(); i++) {
            dp[i][0] = i;
        }

        for (int j = 0; j <= b.length(); j++) {
            dp[0][j] = j;
        }

        for (int i = 1; i <= a.length(); i++) {
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;

                dp[i][j] = Math.min(
                        Math.min(
                                dp[i - 1][j] + 1,
                                dp[i][j - 1] + 1
                        ),
                        dp[i - 1][j - 1] + cost
                );
            }
        }

        return dp[a.length()][b.length()];
    }

    private String normalize(String value) {
        if (value == null) {
            return "";
        }

        String normalized = value.trim().toLowerCase();

        normalized = Normalizer.normalize(normalized, Normalizer.Form.NFD);
        normalized = Pattern.compile("\\p{InCombiningDiacriticalMarks}+")
                .matcher(normalized)
                .replaceAll("");

        normalized = normalized.replace("đ", "d");
        normalized = normalized.replaceAll("[^a-z0-9\\s]", " ");
        normalized = normalized.replaceAll("\\s+", " ");

        return normalized.trim();
    }
}