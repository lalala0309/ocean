package com.review_service.config;

import java.nio.file.Paths;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Value("${app.upload.review-dir}")
    private String reviewUploadDir;

    @Override
    public void addResourceHandlers(
            ResourceHandlerRegistry registry) {

        String uploadPath = Paths.get(reviewUploadDir)
                .toAbsolutePath()
                .normalize()
                .toUri()
                .toString();

        if (!uploadPath.endsWith("/")) {
            uploadPath += "/";
        }

        registry.addResourceHandler("/uploads/reviews/**")
                .addResourceLocations(uploadPath);
    }
}
