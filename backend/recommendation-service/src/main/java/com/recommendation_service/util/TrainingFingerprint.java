package com.recommendation_service.util;

import com.recommendation_service.dto.ServiceDataDTO;

import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;

import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Objects;

public final class TrainingFingerprint {

    private TrainingFingerprint() {
    }


    // =====================================================
    // TẠO FINGERPRINT CHO DỮ LIỆU HUẤN LUYỆN
    // =====================================================

    public static String calculate(
            List<ServiceDataDTO> services
    ) {

        try {

            MessageDigest digest =
                    MessageDigest.getInstance("SHA-256");

            services.stream()

                    .filter(Objects::nonNull)

                    .sorted(
                            Comparator.comparing(
                                    ServiceDataDTO::getServiceId
                            )
                    )

                    .forEach(service -> {

                        update(
                                digest,
                                service.getServiceId()
                        );

                        update(
                                digest,
                                service.getServiceName()
                        );

                        update(
                                digest,
                                service.getDescription()
                        );

                        update(
                                digest,
                                service.getCategoryName()
                        );

                        update(
                                digest,
                                service.getProviderName()
                        );

                        update(
                                digest,
                                service.getPackageText()
                        );
                    });

            return HexFormat.of()
                    .formatHex(digest.digest());

        } catch (NoSuchAlgorithmException exception) {

            throw new IllegalStateException(
                    "Không thể tạo fingerprint",
                    exception
            );
        }
    }


    // =====================================================
    // CẬP NHẬT NỘI DUNG
    // =====================================================

    private static void update(
            MessageDigest digest,
            Object value
    ) {

        String text =
                Objects.toString(value, "");

        byte[] bytes =
                text.getBytes(StandardCharsets.UTF_8);

        digest.update(
                ByteBuffer.allocate(Integer.BYTES)
                        .putInt(bytes.length)
                        .array()
        );

        digest.update(bytes);
    }
}