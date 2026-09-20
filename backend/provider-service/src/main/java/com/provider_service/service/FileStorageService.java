package com.provider_service.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorageService {

    private final Path uploadRoot;

    public FileStorageService(
            @Value("${app.upload.provider-registration-dir:uploads/providers/registration}") String uploadRoot) {
        this.uploadRoot = Paths.get(uploadRoot);
    }

    public String saveFile(MultipartFile file, String folderName) {
        if (file == null || file.isEmpty()) {
            return null;
        }

        try {
            Path folderPath = uploadRoot.resolve(folderName);
            Files.createDirectories(folderPath);

            String originalName = file.getOriginalFilename();
            String extension = ".jpg";

            if (originalName != null && originalName.contains(".")) {
                extension = originalName.substring(originalName.lastIndexOf("."));
            }

            String fileName = UUID.randomUUID() + extension;
            Path filePath = folderPath.resolve(fileName);

            Files.copy(
                    file.getInputStream(),
                    filePath,
                    StandardCopyOption.REPLACE_EXISTING);

            return "/uploads/providers/registration/" + folderName + "/" + fileName;

        } catch (IOException e) {
            throw new RuntimeException("Không thể lưu file upload");
        }
    }
}
