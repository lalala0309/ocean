package com.service_service.service;

import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.beans.factory.annotation.Value;

@Service
public class FileUploadService {

    private final String uploadDir;

    public FileUploadService(@Value("${app.upload.service-dir:uploads/services}") String uploadDir) {
        this.uploadDir = uploadDir;
    }

    /**
     * Upload ảnh bìa: authId_categoryId_serviceId.ext
     */
    public String saveThumbnail(MultipartFile file, String authId,
            Long categoryId, Long serviceId) {
        try {
            String ext = getExtension(file.getOriginalFilename());
            String fileName = authId + "_" + categoryId + "_" + serviceId + ext;
            return saveToDir(file, fileName);
        } catch (Exception e) {
            throw new RuntimeException("Upload ảnh bìa thất bại");
        }
    }

    /**
     * Upload ảnh chi tiết: authId_categoryId_serviceId_sortOrder.ext
     */
    public String saveDetailImage(MultipartFile file, String authId,
            Long categoryId, Long serviceId, int sortOrder) {
        try {
            String ext = getExtension(file.getOriginalFilename());
            String fileName = authId + "_" + categoryId + "_"
                    + serviceId + "_" + sortOrder + ext;
            return saveToDir(file, fileName);
        } catch (Exception e) {
            throw new RuntimeException("Upload ảnh chi tiết thất bại");
        }
    }

    private String saveToDir(MultipartFile file, String fileName) throws Exception {
        File dir = new File(uploadDir);
        if (!dir.exists())
            dir.mkdirs();
        Path path = Paths.get(uploadDir, fileName);
        Files.copy(file.getInputStream(), path, StandardCopyOption.REPLACE_EXISTING);
        return "/uploads/services/" + fileName;
    }

    public void delete(String imageUrl) {
        try {
            if (imageUrl == null || imageUrl.isBlank()) {
                return;
            }

            String prefix = "/uploads/services/";

            if (!imageUrl.startsWith(prefix)) {
                return;
            }

            String fileName = imageUrl.substring(prefix.length());

            if (fileName.isBlank()) {
                return;
            }

            Path baseDir = Paths.get(uploadDir)
                    .toAbsolutePath()
                    .normalize();

            Path filePath = baseDir
                    .resolve(fileName)
                    .normalize();

            // Không cho phép xóa file ngoài thư mục upload
            if (!filePath.getParent().equals(baseDir)) {
                return;
            }

            Files.deleteIfExists(filePath);

        } catch (Exception e) {
            throw new RuntimeException(
                    "Xóa ảnh dịch vụ thất bại", e);
        }
    }

    private String getExtension(String filename) {
        if (filename == null || !filename.contains("."))
            return ".jpg";
        return filename.substring(filename.lastIndexOf('.'));
    }
}
