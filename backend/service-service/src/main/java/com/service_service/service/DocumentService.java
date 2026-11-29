package com.service_service.service;

import com.service_service.dto.DocumentDetailDTO;
import com.service_service.dto.DocumentSummaryDTO;

import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.io.InputStream;

import java.nio.charset.StandardCharsets;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/*
 * =========================================================
 * DOCUMENT SERVICE
 * =========================================================
 *
 * - Đọc tài liệu từ classpath.
 * - Không sử dụng database.
 * - Không cho phép truy cập file tùy ý.
 * - Cache nội dung trong bộ nhớ.
 * - Chỉ hỗ trợ tài liệu đã được khai báo.
 *
 * =========================================================
 */

@Service
public class DocumentService {

    private static final String DOCUMENT_DIRECTORY =
            "documents/";

    /*
     * =====================================================
     * DOCUMENT DEFINITION
     * =====================================================
     */

    private record DocumentDefinition(

            String slug,

            String title,

            String description,

            String version,

            int order

    ) {
    }

    /*
     * =====================================================
     * DOCUMENT CATALOG
     * =====================================================
     */

    private static final List<DocumentDefinition> DEFINITIONS =
            List.of(

                    new DocumentDefinition(
                            "about",
                            "Về Ocean",
                            "Giới thiệu về nền tảng Ocean và mô hình hoạt động.",
                            "1.0",
                            1
                    ),

                    new DocumentDefinition(
                            "guide",
                            "Hướng dẫn sử dụng",
                            "Hướng dẫn tài khoản, đặt dịch vụ, thanh toán và đánh giá.",
                            "1.0",
                            2
                    ),

                    new DocumentDefinition(
                            "terms",
                            "Điều khoản sử dụng",
                            "Quyền, nghĩa vụ và các quy định khi sử dụng Ocean.",
                            "1.0",
                            3
                    ),

                    new DocumentDefinition(
                            "regulations",
                            "Quy chế hoạt động",
                            "Nguyên tắc hoạt động và quy trình giải quyết khiếu nại.",
                            "1.0",
                            4
                    ),

                    new DocumentDefinition(
                            "privacy",
                            "Chính sách bảo mật",
                            "Thông tin về quyền riêng tư và bảo vệ dữ liệu cá nhân.",
                            "1.0",
                            5
                    ),

                    new DocumentDefinition(
                            "cancellation-refund",
                            "Chính sách hủy và hoàn tiền",
                            "Điều kiện hủy dịch vụ và quy trình xử lý hoàn tiền.",
                            "1.0",
                            6
                    ),

                    new DocumentDefinition(
                            "faq",
                            "Câu hỏi thường gặp",
                            "Giải đáp các thắc mắc phổ biến khi sử dụng Ocean.",
                            "1.0",
                            7
                    )
            );

    /*
     * =====================================================
     * DOCUMENT CACHE
     * =====================================================
     */

    private final Map<String, DocumentDetailDTO> documentCache;

    private final List<DocumentSummaryDTO> documentSummaries;

    /*
     * =====================================================
     * INITIALIZE DOCUMENTS
     * =====================================================
     */

    public DocumentService() {

        Map<String, DocumentDetailDTO> cache =
                new LinkedHashMap<>();

        for (DocumentDefinition definition : DEFINITIONS) {

            String content = readDocument(
                    definition.slug()
            );

            DocumentDetailDTO document =
                    new DocumentDetailDTO(

                            definition.slug(),

                            definition.title(),

                            definition.description(),

                            definition.version(),

                            definition.order(),

                            content
                    );

            cache.put(
                    definition.slug(),
                    document
            );
        }

        this.documentCache =
                Collections.unmodifiableMap(cache);

        this.documentSummaries =
                DEFINITIONS.stream()

                        .map(definition ->
                                new DocumentSummaryDTO(

                                        definition.slug(),

                                        definition.title(),

                                        definition.description(),

                                        definition.version(),

                                        definition.order()
                                )
                        )

                        .toList();
    }

    /*
     * =====================================================
     * GET DOCUMENT LIST
     * =====================================================
     */

    public List<DocumentSummaryDTO> getDocuments() {

        return documentSummaries;
    }

    /*
     * =====================================================
     * GET DOCUMENT DETAIL
     * =====================================================
     */

    public DocumentDetailDTO getDocument(String slug) {

        DocumentDetailDTO document =
                documentCache.get(slug);

        if (document == null) {

            throw new ResponseStatusException(

                    HttpStatus.NOT_FOUND,

                    "Không tìm thấy tài liệu."
            );
        }

        return document;
    }

    /*
     * =====================================================
     * READ MARKDOWN FILE
     * =====================================================
     */

    private String readDocument(String slug) {

        String path =
                DOCUMENT_DIRECTORY + slug + ".md";

        ClassPathResource resource =
                new ClassPathResource(path);

        try (
                InputStream inputStream =
                        resource.getInputStream()
        ) {

            return new String(

                    inputStream.readAllBytes(),

                    StandardCharsets.UTF_8
            );

        } catch (IOException exception) {

            throw new IllegalStateException(

                    "Không thể tải tài liệu: " + path,

                    exception
            );
        }
    }
}