package com.payment_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class OceanWalletFileService {

    /*
     * 5 MB.
     */
    private static final long MAX_FILE_SIZE =
            5L * 1024 * 1024;

    private static final Set<String> ALLOWED_CONTENT_TYPES =
            Set.of(
                    "image/jpeg",
                    "image/png",
                    "image/webp"
            );

    private static final String BASE_UPLOAD_DIR =
            "uploads/oceanpay/cccd";

    public String saveCccdImage(
            Long authId,
            MultipartFile file,
            String side
    ) {

        validateAuthId(authId);
        validateSide(side);
        validateImage(file);

        try {

            Path userDirectory = Paths.get(
                    BASE_UPLOAD_DIR,
                    String.valueOf(authId)
            );

            Files.createDirectories(
                    userDirectory
            );

            String extension =
                    resolveExtension(
                            file.getContentType()
                    );

            String fileName =
                    side
                            + "_"
                            + UUID.randomUUID()
                            + extension;

            Path target =
                    userDirectory.resolve(
                            fileName
                    );

            Files.copy(
                    file.getInputStream(),
                    target,
                    StandardCopyOption.REPLACE_EXISTING
            );

            /*
             * Chỉ lưu đường dẫn tương đối vào DB.
             */
            return "/uploads/oceanpay/cccd/"
                    + authId
                    + "/"
                    + fileName;

        } catch (IOException exception) {

            throw new IllegalStateException(
                    "Không thể lưu ảnh CCCD",
                    exception
            );
        }
    }

    private void validateImage(
            MultipartFile file
    ) {

        if (
                file == null
                        || file.isEmpty()
        ) {
            throw new IllegalArgumentException(
                    "Ảnh CCCD không được để trống"
            );
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "Ảnh CCCD không được vượt quá 5MB"
            );
        }

        String contentType =
                file.getContentType();

        if (
                contentType == null
                        || !ALLOWED_CONTENT_TYPES
                        .contains(contentType)
        ) {
            throw new IllegalArgumentException(
                    "Ảnh CCCD chỉ hỗ trợ JPG, PNG hoặc WEBP"
            );
        }
    }

    private void validateSide(String side) {

        if (
                !"front".equals(side)
                        && !"back".equals(side)
        ) {
            throw new IllegalArgumentException(
                    "Loại ảnh CCCD không hợp lệ"
            );
        }
    }

    private String resolveExtension(
            String contentType
    ) {

        if ("image/png".equals(contentType)) {
            return ".png";
        }

        if ("image/webp".equals(contentType)) {
            return ".webp";
        }

        return ".jpg";
    }

    private void validateAuthId(Long authId) {

        if (authId == null || authId <= 0) {
            throw new IllegalArgumentException(
                    "Không xác định được người dùng"
            );
        }
    }
}