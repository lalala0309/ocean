
package com.booking_service.service;

import com.booking_service.dto.BookingTermsResponseDTO;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@Service
public class BookingTermsService {

    // Phiên bản đang được sử dụng
    public static final String CURRENT_VERSION = "1.0";

    public static final String TERMS_TYPE = "BOOKING_NOW";

    private static final String TERMS_FILE =
            "terms/booking-now-v1.0.md";

    // =========================================
    // LẤY ĐIỀU KHOẢN HIỆN TẠI
    // =========================================

    public BookingTermsResponseDTO getCurrentTerms() {

        try {
            ClassPathResource resource =
                    new ClassPathResource(TERMS_FILE);

            if (!resource.exists()) {
                throw new ResponseStatusException(
                        HttpStatus.INTERNAL_SERVER_ERROR,
                        "Không tìm thấy file điều khoản đặt dịch vụ."
                );
            }

            String content;

            try (var inputStream = resource.getInputStream()) {
                content = new String(
                        inputStream.readAllBytes(),
                        StandardCharsets.UTF_8
                );
            }

            return new BookingTermsResponseDTO(
                    TERMS_TYPE,
                    CURRENT_VERSION,
                    "Điều khoản đặt dịch vụ – Đặt ngay",
                    content
            );

        } catch (IOException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Không thể đọc nội dung điều khoản.",
                    exception
            );
        }
    }

    // =========================================
    // KIỂM TRA KHÁCH ĐÃ ĐỒNG Ý
    // =========================================

    public void validateAcceptance(
            Boolean termsAccepted,
            String termsVersion
    ) {

        if (!Boolean.TRUE.equals(termsAccepted)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Vui lòng đọc và đồng ý với điều khoản đặt dịch vụ."
            );
        }

        if (
                termsVersion == null ||
                !CURRENT_VERSION.equals(termsVersion.trim())
        ) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Điều khoản đã được cập nhật. "
                            + "Vui lòng đọc và xác nhận lại."
            );
        }
    }

    public String getCurrentVersion() {
        return CURRENT_VERSION;
    }
}
